// models/DirectChat.js
import mongoose from "mongoose";

const directChatSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  participantIds: {
    type: String,
    unique: true,
    sparse: true
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  unreadCounts: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    count: {
      type: Number,
      default: 0
    }
  }]
}, {
  timestamps: true
});

// Indexes
directChatSchema.index({ participants: 1 });
directChatSchema.index({ lastActivity: -1 });

// Helper function to generate participant key
const getParticipantKey = (id1, id2) => {
  return [id1.toString(), id2.toString()].sort().join('_');
};

// Static method to find or create chat between two users
directChatSchema.statics.findOrCreate = async function(userId1, userId2) {
  const id1 = userId1.toString();
  const id2 = userId2.toString();
  const participantIdsKey = getParticipantKey(id1, id2);
  const sortedIds = [id1, id2].sort();
  
  console.log('🔍 Finding/creating chat for:', participantIdsKey);
  
  // Try to find existing chat
  let chat = await this.findOne({ participantIds: participantIdsKey })
    .populate('participants', 'username email avatar status lastSeen')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'username' }
    });
  
  if (chat) {
    console.log('✅ Found existing chat:', chat._id);
    return chat;
  }
  
  // Also check by participants array
  chat = await this.findOne({
    participants: { $all: sortedIds, $size: 2 }
  }).populate('participants', 'username email avatar status lastSeen');
  
  if (chat) {
    console.log('✅ Found by participants:', chat._id);
    // Add participantIds if missing
    if (!chat.participantIds) {
      await this.updateOne(
        { _id: chat._id },
        { $set: { participantIds: participantIdsKey } }
      );
    }
    return chat;
  }
  
  // Create new chat
  console.log('🆕 Creating new direct chat');
  
  try {
    const newChat = await this.create({
      participants: sortedIds,
      participantIds: participantIdsKey,
      unreadCounts: [
        { user: id1, count: 0 },
        { user: id2, count: 0 }
      ]
    });
    
    await newChat.populate('participants', 'username email avatar status lastSeen');
    console.log('✅ Created new chat:', newChat._id);
    return newChat;
    
  } catch (error) {
    // Handle duplicate key error (race condition)
    if (error.code === 11000) {
      console.log('⚠️ Race condition, finding existing...');
      const existingChat = await this.findOne({ participantIds: participantIdsKey })
        .populate('participants', 'username email avatar status lastSeen');
      if (existingChat) return existingChat;
    }
    throw error;
  }
};

// Static method to update chat with new message
directChatSchema.statics.updateWithMessage = async function(senderId, receiverId, messageId) {
  const participantIdsKey = getParticipantKey(senderId, receiverId);
  const sortedIds = [senderId.toString(), receiverId.toString()].sort();
  
  try {
    const result = await this.findOneAndUpdate(
      { participantIds: participantIdsKey },
      {
        $set: {
          lastMessage: messageId,
          lastActivity: new Date()
        },
        $setOnInsert: {
          participants: sortedIds,
          participantIds: participantIdsKey,
          unreadCounts: [
            { user: senderId, count: 0 },
            { user: receiverId, count: 0 }
          ]
        }
      },
      { 
        upsert: true, 
        new: true 
      }
    );
    
    // Increment unread for receiver
    await this.updateOne(
      { _id: result._id, 'unreadCounts.user': receiverId },
      { $inc: { 'unreadCounts.$.count': 1 } }
    );
    
    return result;
  } catch (error) {
    console.error('⚠️ updateWithMessage error:', error.message);
    // Don't throw - let message sending continue
  }
};

// Instance method
directChatSchema.methods.getOtherParticipant = function(userId) {
  const userIdStr = userId.toString();
  return this.participants.find(p => {
    const pId = p._id ? p._id.toString() : p.toString();
    return pId !== userIdStr;
  });
};

const DirectChat = mongoose.model("DirectChat", directChatSchema);
export default DirectChat;