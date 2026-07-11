import express from "express";
import {
  authorizeStoryAdmin,
  createStory,
  deleteStory,
  getStories,
  getStoryById,
  updateStory,
} from "../controllers/storyController.js";
import authenticateJWT from "../middlewares/auth.js";
import { imageUpload } from "../middlewares/upload.js";

const router = express.Router();

router.get("/", getStories);
router.get("/:storyId", getStoryById);
router.post("/", authenticateJWT, authorizeStoryAdmin, imageUpload.single("image"), createStory);
router.patch("/:storyId", authenticateJWT, authorizeStoryAdmin, imageUpload.single("image"), updateStory);
router.delete("/:storyId", authenticateJWT, authorizeStoryAdmin, deleteStory);

export default router;
