// const { Server } = require('socket.io');
// const Message = require('./models/Message.js');

// const users = new Map();

// const initializeSocket = (server) => {
//   const io = new Server(server, {
//     cors: {
//       origin: 'http://localhost:5173',
//       credentials: true
//     }
//   });

//   io.on('connection', (socket) => {
//     console.log('User connected:', socket.id);

//     socket.on('user_connected', (userId) => {
//       users.set(userId, socket.id);
//       io.emit('users_online', Array.from(users.keys()));
//     });

//     socket.on('send_message', async (data) => {
//       try {
//         const message = new Message({
//           sender: data.sender,
//           receiver: data.receiver,
//           content: data.content
//         });
//         await message.save();

//         const receiverSocketId = users.get(data.receiver);
//         if (receiverSocketId) {
//           io.to(receiverSocketId).emit('receive_message', {
//             _id: message._id,
//             sender: data.sender,
//             receiver: data.receiver,
//             content: data.content,
//             timestamp: message.timestamp
//           });
//         }

//         socket.emit('message_sent', {
//           _id: message._id,
//           sender: data.sender,
//           receiver: data.receiver,
//           content: data.content,
//           timestamp: message.timestamp
//         });
//       } catch (error) {
//         console.error('Error sending message:', error);
//       }
//     });

//     socket.on('disconnect', () => {
//       for (let [userId, socketId] of users.entries()) {
//         if (socketId === socket.id) {
//           users.delete(userId);
//           io.emit('users_online', Array.from(users.keys()));
//           break;
//         }
//       }
//       console.log('User disconnected:', socket.id);
//     });
//   });

//   return io;
// };

// module.exports = { initializeSocket };

import { Server } from "socket.io";
import Message from "./models/Message.js";

const users = new Map();

export const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: true, // Allow all origins
      credentials: true,
      methods: ["GET", "POST"]
    },
  });

  io.on("connection", (socket) => {
    console.log("🔌 User connected:", socket.id);

    // When user comes online - handle both formats
    socket.on("user_connected", (data) => {
      // Handle both: userId string OR { userId, token } object
      let userId;
      
      if (typeof data === "object" && data.userId) {
        userId = data.userId;
      } else if (typeof data === "string") {
        userId = data;
      } else {
        console.log("❌ Invalid user_connected data:", data);
        return;
      }

      // Remove old socket for same user
      for (const [uid, sid] of users.entries()) {
        if (uid === userId && sid !== socket.id) {
          users.delete(uid);
        }
      }

      users.set(userId, socket.id);
      socket.userId = userId;

      console.log("✅ User online:", userId);
      console.log("👥 Online users:", Array.from(users.keys()));

      io.emit("users_online", Array.from(users.keys()));
    });

    // Send message
    socket.on("send_message", async (data) => {
      try {
        console.log("📨 Message:", data.sender, "→", data.receiver);

        if (!data.sender || !data.receiver || !data.content) {
          socket.emit("message_error", { error: "Missing fields" });
          return;
        }

        const message = new Message({
          sender: data.sender,
          receiver: data.receiver,
          content: data.content.trim(),
        });

        await message.save();

        const payload = {
          _id: message._id.toString(),
          sender: message.sender.toString(),
          receiver: message.receiver.toString(),
          content: message.content,
          createdAt: message.createdAt,
          timestamp: message.createdAt, // For compatibility
          read: false
        };

        // Send to receiver if online
        const receiverSocketId = users.get(data.receiver);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("receive_message", payload);
          console.log("📤 Sent to receiver");
        } else {
          console.log("📭 Receiver offline");
        }

        // Confirm to sender
        socket.emit("message_sent", payload);
        console.log("✅ Message saved & confirmed");

      } catch (error) {
        console.error("❌ Message error:", error);
        socket.emit("message_error", { error: error.message });
      }
    });

    // Typing indicators
    socket.on("typing", (data) => {
      const receiverSocketId = users.get(data.receiver);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("user_typing", { userId: socket.userId });
      }
    });

    socket.on("stop_typing", (data) => {
      const receiverSocketId = users.get(data.receiver);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("user_stop_typing", { userId: socket.userId });
      }
    });

    // On disconnect
    socket.on("disconnect", () => {
      for (const [userId, socketId] of users.entries()) {
        if (socketId === socket.id) {
          users.delete(userId);
          io.emit("users_online", Array.from(users.keys()));
          console.log("👤 User offline:", userId);
          break;
        }
      }
      console.log("🔌 Disconnected:", socket.id);
    });
  });

  return io;
};