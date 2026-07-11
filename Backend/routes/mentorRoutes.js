import express from "express";
import {
  createMentorSessionReview,
  createOrUpdateMyMentorProfile,
  createMentorServiceOrder,
  getMentorBySlug,
  getMentors,
  getMyConductedSessions,
  getMyMentorProfile,
  getMyMentorshipSessions,
  updateMyMentorStatus,
  verifyMentorServicePayment,
} from "../controllers/mentorController.js";
import authenticateJWT from "../middlewares/auth.js";
import { imageUpload } from "../middlewares/upload.js";

const router = express.Router();

router.get("/", getMentors);
router.get("/me", authenticateJWT, getMyMentorProfile);
router.get("/me/sessions", authenticateJWT, getMyConductedSessions);
router.get("/student/sessions", authenticateJWT, getMyMentorshipSessions);
router.post("/student/sessions/:sessionId/review", authenticateJWT, createMentorSessionReview);
router.put(
  "/me",
  authenticateJWT,
  imageUpload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  createOrUpdateMyMentorProfile,
);
router.patch("/me/status", authenticateJWT, updateMyMentorStatus);
router.post("/:profileSlug/services/orders", authenticateJWT, createMentorServiceOrder);
router.post("/:profileSlug/services/verify", authenticateJWT, verifyMentorServicePayment);
router.get("/:profileSlug", getMentorBySlug);

export default router;
