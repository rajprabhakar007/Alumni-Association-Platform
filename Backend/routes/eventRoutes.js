import express from "express";
import {
  authorizeEventCreator,
  authorizeEventManager,
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  getEventRegistrations,
  getRegisteredEvents,
  registerForEvent,
  updateEvent,
} from "../controllers/eventController.js";
import authenticateJWT from "../middlewares/auth.js";
import { imageUpload } from "../middlewares/upload.js";

const router = express.Router();

router.get("/", getEvents);
router.get("/registered/me", authenticateJWT, getRegisteredEvents);
router.get("/:eventId", getEventById);
router.get("/:eventId/registrations", authenticateJWT, authorizeEventManager, getEventRegistrations);
router.post("/", authenticateJWT, authorizeEventCreator, imageUpload.single("image"), createEvent);
router.patch("/:eventId", authenticateJWT, authorizeEventManager, imageUpload.single("image"), updateEvent);
router.delete("/:eventId", authenticateJWT, authorizeEventManager, deleteEvent);
router.post("/:eventId/registrations", authenticateJWT, registerForEvent);

export default router;
