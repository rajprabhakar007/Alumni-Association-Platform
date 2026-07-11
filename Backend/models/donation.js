import mongoose from "mongoose";

const contributionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    donorName: { type: String, trim: true, default: "" },
    donorEmail: { type: String, trim: true, default: "" },
    amount: { type: Number, required: true, min: 1 },
    message: { type: String, trim: true, default: "" },
    anonymous: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["initiated", "paid", "failed"],
      default: "initiated",
      index: true,
    },
    razorpayOrderId: { type: String, trim: true, default: "", index: true },
    razorpayPaymentId: { type: String, trim: true, default: "" },
    razorpaySignature: { type: String, trim: true, default: "" },
    donatedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);

const donationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "General" },
    description: { type: String, required: true, trim: true },
    organizer: { type: String, trim: true, default: "" },
    beneficiaries: { type: String, trim: true, default: "" },
    impactAreas: [{ type: String, trim: true }],
    goalAmount: { type: Number, required: true, min: 1 },
    raisedAmount: { type: Number, default: 0, min: 0 },
    donorCount: { type: Number, default: 0, min: 0 },
    currency: { type: String, trim: true, default: "INR" },
    deadline: { type: Date, default: null },
    status: {
      type: String,
      enum: ["active", "paused", "completed"],
      default: "active",
      index: true,
    },
    imageUrl: { type: String, trim: true, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    contributions: [contributionSchema],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

donationSchema.index({ status: 1, createdAt: -1 });
donationSchema.index({ category: 1, createdAt: -1 });
donationSchema.index({ "contributions.user": 1, createdAt: -1 });

export default mongoose.models.Donation || mongoose.model("Donation", donationSchema);
