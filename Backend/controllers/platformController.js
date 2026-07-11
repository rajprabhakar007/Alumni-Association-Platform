import mongoose from "mongoose";
import {
  PlatformDonation,
  PlatformDonationCampaign,
  PlatformMentorshipRequest,
} from "../models/platform.js";

const seedCampaigns = [
  {
    id: "seed-campaign-1",
    title: "Student Innovation Fund",
    goal: 1200000,
    raised: 740000,
    donors: 148,
    category: "Student Projects",
    description: "Support student teams building prototypes, patents, and startup ideas.",
  },
  {
    id: "seed-campaign-2",
    title: "Need-Based Scholarships",
    goal: 2000000,
    raised: 1360000,
    donors: 212,
    category: "Scholarships",
    description: "Help deserving students continue their engineering education.",
  },
];

const seedMentorshipRequests = [
  {
    id: "seed-mentor-1",
    studentName: "Anjali Desai",
    topic: "Frontend internship preparation",
    branch: "Computer Science",
    status: "Open",
    preferredMode: "Video call",
  },
];

const sendError = (res, error) => {
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

const getUserId = (req) => req.user?.id || null;

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const getDonationCampaigns = async (req, res) => {
  try {
    const campaigns = await PlatformDonationCampaign.find().sort({ createdAt: -1 });
    res.json({ success: true, campaigns: campaigns.length ? campaigns : seedCampaigns });
  } catch (error) {
    sendError(res, error);
  }
};

export const createDonationCampaign = async (req, res) => {
  try {
    const campaign = await PlatformDonationCampaign.create(req.body);
    res.status(201).json({ success: true, campaign });
  } catch (error) {
    sendError(res, error);
  }
};

export const createDonation = async (req, res) => {
  try {
    const donation = await PlatformDonation.create({
      ...req.body,
      user: getUserId(req),
      campaignId: isObjectId(req.body.campaignId) ? req.body.campaignId : null,
    });

    if (donation.campaignId) {
      await PlatformDonationCampaign.findByIdAndUpdate(donation.campaignId, {
        $inc: { raised: donation.amount, donors: 1 },
      });
    }

    res.status(201).json({ success: true, donation });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMentorshipRequests = async (req, res) => {
  try {
    const requests = await PlatformMentorshipRequest.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      requests: requests.length ? requests : seedMentorshipRequests,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const createMentorshipRequest = async (req, res) => {
  try {
    const request = await PlatformMentorshipRequest.create({
      ...req.body,
      user: getUserId(req),
    });

    res.status(201).json({ success: true, request });
  } catch (error) {
    sendError(res, error);
  }
};
