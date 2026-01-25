// routes/message.routes.js
import express from "express";
import {
  getGroupMessages,
  getDirectMessages,
  markAsRead,
  getUnreadCounts,
  deleteMessage
} from "../controllers/message.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authMiddleware);

// Messages
router.get("/group/:groupId", getGroupMessages);
router.get("/dm/:userId", getDirectMessages);
router.get("/unread", getUnreadCounts);
router.put("/:chatId/read", markAsRead);
router.delete("/:messageId", deleteMessage);

export default router;