import mongoose from "mongoose";

const commonOptions = { timestamps: true };

const donationCampaignSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    goal: { type: Number, required: true },
    raised: { type: Number, default: 0 },
    donors: { type: Number, default: 0 },
    category: { type: String, trim: true, default: "General" },
    description: { type: String, required: true, trim: true },
  },
  commonOptions,
);

const donationSchema = new mongoose.Schema(
  {
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: "PlatformDonationCampaign", default: null },
    donorName: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 },
    message: { type: String, trim: true, default: "" },
    status: { type: String, default: "pledged" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  commonOptions,
);

const mentorshipRequestSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true },
    branch: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    preferredMode: { type: String, trim: true, default: "Video call" },
    status: { type: String, enum: ["Open", "Matched", "Closed"], default: "Open" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  commonOptions,
);

export const PlatformDonationCampaign =
  mongoose.models.PlatformDonationCampaign ||
  mongoose.model("PlatformDonationCampaign", donationCampaignSchema);

export const PlatformDonation =
  mongoose.models.PlatformDonation || mongoose.model("PlatformDonation", donationSchema);

export const PlatformMentorshipRequest =
  mongoose.models.PlatformMentorshipRequest ||
  mongoose.model("PlatformMentorshipRequest", mentorshipRequestSchema);
