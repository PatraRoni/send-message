// models/Message.js
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  // Message type: 'direct' or 'group'
  type: {
    type: String,
    enum: ['direct', 'group'],
    required: true,
    default: 'direct'
  },
  
  // Sender (always required)
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // For direct messages
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: function() {
      return this.type === 'direct';
    }
  },
  
  // For group messages
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: function() {
      return this.type === 'group';
    }
  },
  
  // Message content
  content: {
    type: String,
    required: [true, 'Message content is required'],
    trim: true,
    maxlength: [5000, 'Message cannot exceed 5000 characters']
  },
  
  // Content type for future media support
  contentType: {
    type: String,
    enum: ['text', 'image', 'file', 'audio', 'video'],
    default: 'text'
  },
  
  // For tracking who has read the message (group messages)
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // For direct messages - simple read flag
  read: {
    type: Boolean,
    default: false
  },
  
  // Reply to another message (optional)
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  
  // Soft delete
  deleted: {
    type: Boolean,
    default: false
  },
  
  deletedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Compound indexes for efficient querying
messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });
messageSchema.index({ group: 1, createdAt: -1 });
messageSchema.index({ type: 1, createdAt: -1 });

// Method to check if user has read the message
messageSchema.methods.hasUserRead = function(userId) {
  if (this.type === 'direct') {
    return this.read || this.sender.toString() === userId.toString();
  }
  return this.readBy.some(r => r.user.toString() === userId.toString()) ||
         this.sender.toString() === userId.toString();
};

// Static method to get unread count for user
messageSchema.statics.getUnreadCount = async function(userId, chatId, isGroup = false) {
  if (isGroup) {
    return this.countDocuments({
      group: chatId,
      sender: { $ne: userId },
      'readBy.user': { $ne: userId },
      deleted: false
    });
  } else {
    return this.countDocuments({
      $or: [
        { sender: chatId, receiver: userId },
      ],
      read: false,
      deleted: false
    });
  }
};

const Message = mongoose.model("Message", messageSchema);
export default Message;