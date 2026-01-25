// socket.js
import { Server } from "socket.io";
import { socketAuthMiddleware } from "./middleware/auth.middleware.js";
import Message from "./models/Message.js";
import Group from "./models/Group.js";
import DirectChat from "./models/DirectChat.js";
import User from "./models/User.js";

let io = null;
const onlineUsers = new Map();
const typingUsers = new Map();

export const getIO = () => io;

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: true,
      credentials: true,
      methods: ["GET", "POST"]
    },
    pingTimeout: 60000,
    pingInterval: 25000
  });

  io.use(socketAuthMiddleware);

  io.on("connection", async (socket) => {
    const userId = socket.userId;
    const username = socket.user?.username;

    console.log(`🔌 User connected: ${username} (${socket.id})`);

    // Add to online users
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    // Join personal room
    socket.join(`user:${userId}`);

    // Join all group rooms
    try {
      const userGroups = await Group.find({ members: userId }).select('_id');
      userGroups.forEach(group => {
        socket.join(`group:${group._id}`);
      });
    } catch (err) {
      console.error('Error joining group rooms:', err);
    }

    // Update user status
    try {
      await User.findByIdAndUpdate(userId, { 
        status: 'online',
        lastSeen: new Date()
      });
    } catch (err) {
      console.error('Error updating user status:', err);
    }

    broadcastOnlineUsers();

    // ==================== EVENT HANDLERS ====================

    socket.on("user_connected", () => {
      console.log(`✅ User connection confirmed: ${username}`);
      broadcastOnlineUsers();
    });

    socket.on("join_chat", async ({ chatId }) => {
      socket.join(`chat:${chatId}`);
      console.log(`👤 ${username} joined chat: ${chatId}`);
    });

    socket.on("leave_chat", ({ chatId }) => {
      socket.leave(`chat:${chatId}`);
      console.log(`👤 ${username} left chat: ${chatId}`);
    });

    // Send message handler
    socket.on("send_message", async (data) => {
      try {
        const { chatId, content, isGroup, replyTo } = data;

        console.log(`📨 Processing message from ${username}:`, { chatId, isGroup, contentLength: content?.length });

        if (!content || !content.trim()) {
          socket.emit("message_error", { error: "Message content is required" });
          return;
        }

        if (!chatId) {
          socket.emit("message_error", { error: "Chat ID is required" });
          return;
        }

        let message;
        let payload;

        if (isGroup) {
          // ==================== GROUP MESSAGE ====================
          const group = await Group.findById(chatId);
          
          if (!group) {
            socket.emit("message_error", { error: "Group not found" });
            return;
          }

          if (!group.isMember(userId)) {
            socket.emit("message_error", { error: "You are not a member of this group" });
            return;
          }

          if (group.settings?.onlyAdminsCanPost && !group.isAdmin(userId)) {
            socket.emit("message_error", { error: "Only admins can post in this group" });
            return;
          }

          // Create message
          message = await Message.create({
            type: 'group',
            sender: userId,
            group: chatId,
            content: content.trim(),
            replyTo,
            readBy: [{ user: userId, readAt: new Date() }]
          });

          // Update group
          await Group.findByIdAndUpdate(chatId, {
            lastMessage: message._id,
            lastActivity: new Date()
          });

          // Populate sender
          await message.populate('sender', 'username email avatar');

          payload = {
            _id: message._id.toString(),
            type: 'group',
            sender: message.sender,
            group: chatId,
            content: message.content,
            createdAt: message.createdAt,
            readBy: message.readBy
          };

          // Broadcast to all group members
          io.to(`group:${chatId}`).emit("receive_message", payload);
          
          console.log(`📤 Group message sent to ${group.name}`);

        } else {
          // ==================== DIRECT MESSAGE ====================
          
          // Create the message first
          message = await Message.create({
            type: 'direct',
            sender: userId,
            receiver: chatId,
            content: content.trim(),
            replyTo
          });

          // Populate sender and receiver
          await message.populate('sender', 'username email avatar');
          await message.populate('receiver', 'username email avatar');

          payload = {
            _id: message._id.toString(),
            type: 'direct',
            sender: message.sender,
            receiver: message.receiver,
            content: message.content,
            createdAt: message.createdAt,
            read: false
          };

          // Update DirectChat (with error handling)
          try {
            await DirectChat.updateWithMessage(userId, chatId, message._id);
          } catch (chatError) {
            console.error('⚠️ Error updating DirectChat (message still sent):', chatError.message);
            // Don't fail the message send if DirectChat update fails
          }

          // Send to receiver
          io.to(`user:${chatId}`).emit("receive_message", payload);
          
          console.log(`📤 Direct message sent to user: ${chatId}`);
        }

        // Always confirm to sender
        socket.emit("message_sent", payload);
        console.log(`✅ Message confirmed to sender: ${message._id}`);

      } catch (error) {
        console.error("❌ Send message error:", error);
        socket.emit("message_error", { 
          error: "Failed to send message. Please try again." 
        });
      }
    });

    // Typing indicators
    socket.on("typing", ({ chatId, isGroup }) => {
      const key = `${chatId}:${userId}`;
      typingUsers.set(key, Date.now());

      const data = { chatId, userId, username };

      if (isGroup) {
        socket.to(`group:${chatId}`).emit("user_typing", data);
      } else {
        io.to(`user:${chatId}`).emit("user_typing", data);
      }
    });

    socket.on("stop_typing", ({ chatId, isGroup }) => {
      const key = `${chatId}:${userId}`;
      typingUsers.delete(key);

      const data = { chatId, userId };

      if (isGroup) {
        socket.to(`group:${chatId}`).emit("user_stop_typing", data);
      } else {
        io.to(`user:${chatId}`).emit("user_stop_typing", data);
      }
    });

    // Mark messages as read
    socket.on("mark_read", async ({ chatId, isGroup }) => {
      try {
        if (isGroup) {
          await Message.updateMany(
            {
              group: chatId,
              type: 'group',
              sender: { $ne: userId },
              'readBy.user': { $ne: userId }
            },
            {
              $push: { readBy: { user: userId, readAt: new Date() } }
            }
          );
        } else {
          await Message.updateMany(
            {
              sender: chatId,
              receiver: userId,
              type: 'direct',
              read: false
            },
            { $set: { read: true } }
          );

          // Reset unread count
          const sortedIds = [userId, chatId].sort().join('_');
          await DirectChat.updateOne(
            { participantIds: sortedIds, 'unreadCounts.user': userId },
            { $set: { 'unreadCounts.$.count': 0 } }
          );

          // Notify sender
          io.to(`user:${chatId}`).emit("messages_read", { by: userId, chatId: userId });
        }
      } catch (error) {
        console.error("❌ Mark read error:", error);
      }
    });

    // Disconnect handler
    socket.on("disconnect", async () => {
      console.log(`🔌 User disconnected: ${username} (${socket.id})`);

      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          
          try {
            await User.findByIdAndUpdate(userId, {
              status: 'offline',
              lastSeen: new Date()
            });
          } catch (err) {
            console.error('Error updating offline status:', err);
          }
          
          broadcastOnlineUsers();
        }
      }

      // Clear typing status
      for (const key of typingUsers.keys()) {
        if (key.endsWith(`:${userId}`)) {
          typingUsers.delete(key);
        }
      }
    });
  });

  // Cleanup stale typing indicators
  setInterval(() => {
    const now = Date.now();
    for (const [key, timestamp] of typingUsers) {
      if (now - timestamp > 5000) {
        typingUsers.delete(key);
        const [chatId, typingUserId] = key.split(':');
        io.emit("user_stop_typing", { chatId, userId: typingUserId });
      }
    }
  }, 5000);

  console.log("✅ Socket.IO initialized");
  return io;
};

function broadcastOnlineUsers() {
  const onlineUserIds = Array.from(onlineUsers.keys());
  io.emit("users_online", onlineUserIds);
  console.log(`👥 Online users: ${onlineUserIds.length}`);
}

export const isUserOnline = (userId) => onlineUsers.has(userId.toString());
export const getOnlineUsersCount = () => onlineUsers.size;

export const emitToUser = (userId, event, data) => {
  if (io) io.to(`user:${userId}`).emit(event, data);
};

export const emitToGroup = (groupId, event, data) => {
  if (io) io.to(`group:${groupId}`).emit(event, data);
};