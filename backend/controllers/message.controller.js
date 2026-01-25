// controllers/message.controller.js
import Message from "../models/Message.js";
import Group from "../models/Group.js";
import DirectChat from "../models/DirectChat.js";

// Get group messages with pagination
export const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Verify user is group member
    const group = await Group.findById(groupId);
    
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    if (!group.isMember(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group'
      });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find({
      group: groupId,
      type: 'group',
      deleted: false
    })
    .populate('sender', 'username email avatar')
    .populate('replyTo')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .lean();

    // Reverse to get chronological order
    messages.reverse();

    // Get total count for pagination
    const total = await Message.countDocuments({
      group: groupId,
      type: 'group',
      deleted: false
    });

    console.log(`💬 Found ${messages.length} group messages`);

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('❌ Get group messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching messages'
    });
  }
};

// Get direct messages between two users
export const getDirectMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find({
      type: 'direct',
      deleted: false,
      $or: [
        { sender: req.userId, receiver: userId },
        { sender: userId, receiver: req.userId }
      ]
    })
    .populate('sender', 'username email avatar')
    .populate('receiver', 'username email avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .lean();

    // Reverse to get chronological order
    messages.reverse();

    // Get total count
    const total = await Message.countDocuments({
      type: 'direct',
      deleted: false,
      $or: [
        { sender: req.userId, receiver: userId },
        { sender: userId, receiver: req.userId }
      ]
    });

    console.log(`💬 Found ${messages.length} direct messages`);

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('❌ Get direct messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching messages'
    });
  }
};

// Mark messages as read
export const markAsRead = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { isGroup } = req.query;

    let result;

    if (isGroup === 'true') {
      // Mark group messages as read
      result = await Message.updateMany(
        {
          group: chatId,
          type: 'group',
          sender: { $ne: req.userId },
          'readBy.user': { $ne: req.userId }
        },
        {
          $push: {
            readBy: {
              user: req.userId,
              readAt: new Date()
            }
          }
        }
      );
    } else {
      // Mark direct messages as read
      result = await Message.updateMany(
        {
          sender: chatId,
          receiver: req.userId,
          type: 'direct',
          read: false
        },
        { $set: { read: true } }
      );

      // Update unread count in DirectChat
      await DirectChat.updateOne(
        {
          participants: { $all: [req.userId, chatId] },
          'unreadCounts.user': req.userId
        },
        {
          $set: { 'unreadCounts.$.count': 0 }
        }
      );
    }

    console.log(`✅ Marked ${result.modifiedCount} messages as read`);

    res.json({
      success: true,
      count: result.modifiedCount
    });
  } catch (error) {
    console.error('❌ Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking messages as read'
    });
  }
};

// Get unread counts for all chats
export const getUnreadCounts = async (req, res) => {
  try {
    // Get unread direct message counts
    const directUnread = await Message.aggregate([
      {
        $match: {
          receiver: req.userId,
          type: 'direct',
          read: false,
          deleted: false
        }
      },
      {
        $group: {
          _id: '$sender',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get unread group message counts
    const userGroups = await Group.find({ members: req.userId }).select('_id');
    const groupIds = userGroups.map(g => g._id);

    const groupUnread = await Message.aggregate([
      {
        $match: {
          group: { $in: groupIds },
          type: 'group',
          sender: { $ne: req.userId },
          'readBy.user': { $ne: req.userId },
          deleted: false
        }
      },
      {
        $group: {
          _id: '$group',
          count: { $sum: 1 }
        }
      }
    ]);

    // Format response
    const unreadCounts = {};
    
    directUnread.forEach(item => {
      unreadCounts[item._id.toString()] = item.count;
    });
    
    groupUnread.forEach(item => {
      unreadCounts[item._id.toString()] = item.count;
    });

    res.json(unreadCounts);
  } catch (error) {
    console.error('❌ Get unread counts error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching unread counts'
    });
  }
};

// Delete message (soft delete)
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Only sender can delete their message
    if (message.sender.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own messages'
      });
    }

    message.deleted = true;
    message.deletedAt = new Date();
    message.content = 'This message was deleted';
    await message.save();

    res.json({
      success: true,
      message: 'Message deleted'
    });
  } catch (error) {
    console.error('❌ Delete message error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting message'
    });
  }
};