// routes/chat.routes.js
import express from "express";
import DirectChat from "../models/DirectChat.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authMiddleware);

// Get all direct chats for current user
router.get("/direct", async (req, res) => {
  try {
    const chats = await DirectChat.find({
      participants: req.userId
    })
    .populate('participants', 'username email avatar status lastSeen')
    .populate({
      path: 'lastMessage',
      populate: {
        path: 'sender',
        select: 'username'
      }
    })
    .sort({ lastActivity: -1 });

    console.log(`💬 Found ${chats.length} direct chats`);
    res.json(chats);
  } catch (error) {
    console.error('❌ Get direct chats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching chats'
    });
  }
});

// Create or get direct chat with a user
router.post("/direct", async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    if (userId === req.userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create chat with yourself'
      });
    }

    const chat = await DirectChat.findOrCreate(req.userId, userId);
    
    console.log(`✅ Direct chat created/found: ${chat._id}`);
    res.json(chat);
  } catch (error) {
    console.error('❌ Create direct chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating chat'
    });
  }
});

export default router;