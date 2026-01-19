import express from "express";
import Message from "../models/Message.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

// Get all users except current user
router.get("/users", authMiddleware, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.userId } })
      .select("username email")
      .sort({ username: 1 });

    console.log(`👥 Found ${users.length} users`);
    res.json(users);
  } catch (error) {
    console.error("❌ Get users error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Get messages between two users
router.get("/messages/:userId", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;

    const messages = await Message.find({
      $or: [
        { sender: req.userId, receiver: userId },
        { sender: userId, receiver: req.userId },
      ],
    })
      .sort({ createdAt: 1 }) // Use createdAt instead of timestamp
      .limit(100)
      .lean(); // Use lean for better performance

    // Normalize message format
    const formattedMessages = messages.map((msg) => ({
      _id: msg._id.toString(),
      sender: msg.sender.toString(),
      receiver: msg.receiver.toString(),
      content: msg.content,
      createdAt: msg.createdAt || msg.timestamp,
      read: msg.read,
    }));

    console.log(`💬 Found ${messages.length} messages`);
    res.json(formattedMessages);
  } catch (error) {
    console.error("❌ Get messages error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Mark messages as read
router.put("/messages/read/:userId", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await Message.updateMany(
      { sender: userId, receiver: req.userId, read: false },
      { $set: { read: true } }
    );

    console.log(`✅ Marked ${result.modifiedCount} messages as read`);
    res.json({ message: "Messages marked as read", count: result.modifiedCount });
  } catch (error) {
    console.error("❌ Mark read error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

export default router;