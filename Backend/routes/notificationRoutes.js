import express from "express";
import {
  getMyNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  streamNotifications,
} from "../controllers/notificationController.js";
import authenticateJWT from "../middlewares/auth.js";

const router = express.Router();

router.get("/", authenticateJWT, getMyNotifications);
router.get("/count", authenticateJWT, getUnreadNotificationCount);
router.get("/stream", streamNotifications);
router.patch("/read-all", authenticateJWT, markAllNotificationsAsRead);
router.patch("/:notificationId/read", authenticateJWT, markNotificationAsRead);

export default router;
