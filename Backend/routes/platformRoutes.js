import express from "express";
import authenticateJWT from "../middlewares/auth.js";
import {
  createDonation,
  createDonationCampaign,
  createMentorshipRequest,
  getDonationCampaigns,
  getMentorshipRequests,
} from "../controllers/platformController.js";

const router = express.Router();

router.get("/donations/campaigns", getDonationCampaigns);
router.post("/donations/campaigns", authenticateJWT, createDonationCampaign);
router.post("/donations", authenticateJWT, createDonation);

router.get("/mentorship", getMentorshipRequests);
router.post("/mentorship", authenticateJWT, createMentorshipRequest);

export default router;
