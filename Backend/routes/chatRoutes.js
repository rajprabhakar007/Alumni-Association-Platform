import express from "express";
import authenticateJWT from "../middlewares/auth.js";
import {
  createDirectChat,
  createGroupChat,
  getMyChats,
  getChatById,
  getChatMessages,
  getUnreadMessageCount,
  markChatAsRead,
  sendMessage,
} from "../controllers/chatController.js";

const router = express.Router();

router.get("/", authenticateJWT, getMyChats);
router.post("/", authenticateJWT, createDirectChat);
router.post("/group", authenticateJWT, createGroupChat);
router.get("/unread-count", authenticateJWT, getUnreadMessageCount);
router.get("/:chatId", authenticateJWT, getChatById);
router.get("/:chatId/messages", authenticateJWT, getChatMessages);
router.post("/:chatId/messages", authenticateJWT, sendMessage);
router.patch("/:chatId/read", authenticateJWT, markChatAsRead);

export default router;
