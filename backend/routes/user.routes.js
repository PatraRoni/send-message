// routes/user.routes.js
import express from "express";
import { 
  getUsers, 
  searchUsers, 
  getUserById, 
  updateProfile 
} from "../controllers/user.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getUsers);
router.get("/search", searchUsers);
router.get("/:id", getUserById);
router.put("/profile", updateProfile);

export default router;