// routes/group.routes.js
import express from "express";
import {
  createGroup,
  getGroups,
  getGroupById,
  updateGroup,
  deleteGroup,
  addMembers,
  removeMember,
  leaveGroup,
  makeAdmin,
  removeAdmin
} from "../controllers/group.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authMiddleware);

// Group CRUD
router.post("/", createGroup);
router.get("/", getGroups);
router.get("/:id", getGroupById);
router.put("/:id", updateGroup);
router.delete("/:id", deleteGroup);

// Member management
router.post("/:id/members", addMembers);
router.delete("/:id/members/:userId", removeMember);
router.post("/:id/leave", leaveGroup);

// Admin management
router.post("/:id/admins/:userId", makeAdmin);
router.delete("/:id/admins/:userId", removeAdmin);

export default router;