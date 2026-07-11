import express from "express";
import {
  acceptConnectionRequest,
  getConnectionStatus,
  getConnectionStatuses,
  getMyConnections,
  rejectConnectionRequest,
  removeConnection,
  sendConnectionRequest,
} from "../controllers/connectionController.js";
import authenticateJWT from "../middlewares/auth.js";

const router = express.Router();

router.get("/", authenticateJWT, getMyConnections);
router.get("/statuses", authenticateJWT, getConnectionStatuses);
router.get("/status/:userId", authenticateJWT, getConnectionStatus);
router.post("/:userId", authenticateJWT, sendConnectionRequest);
router.patch("/:connectionId/accept", authenticateJWT, acceptConnectionRequest);
router.patch("/:connectionId/reject", authenticateJWT, rejectConnectionRequest);
router.delete("/:userId", authenticateJWT, removeConnection);

export default router;
