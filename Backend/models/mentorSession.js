import mongoose from "mongoose";

const mentorSessionSchema = new mongoose.Schema(
  {
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mentor",
      required: true,
      index: true,
    },
    mentee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    menteeName: {
      type: String,
      required: true,
      trim: true,
    },
    menteeEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    serviceTitle: {
      type: String,
      required: true,
      trim: true,
    },
    serviceType: {
      type: String,
      enum: [
        "1:1 Call",
        "Career Guidance",
        "Resume Review",
        "Mock Interview",
        "Portfolio Review",
        "Resource",
      ],
      default: "1:1 Call",
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    durationMinutes: {
      type: Number,
      min: 0,
      default: 30,
    },
    amount: {
      type: Number,
      min: 0,
      default: 0,
    },
    currency: {
      type: String,
      trim: true,
      default: "INR",
    },
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled", "no-show"],
      default: "scheduled",
      index: true,
    },
    attendanceStatus: {
      type: String,
      enum: ["attended", "missed", "not-marked"],
      default: "not-marked",
    },
    meetingMode: {
      type: String,
      enum: ["Video call", "Chat", "Email", "Campus meetup"],
      default: "Video call",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    outcome: {
      type: String,
      trim: true,
      default: "",
    },
    paymentStatus: {
      type: String,
      enum: ["initiated", "paid", "failed"],
      default: "initiated",
      index: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: "",
    },
    razorpaySignature: {
      type: String,
      trim: true,
      default: "",
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

mentorSessionSchema.index({ mentor: 1, status: 1, scheduledAt: -1 });

const MentorSession =
  mongoose.models.MentorSession ||
  mongoose.model("MentorSession", mentorSessionSchema);

export default MentorSession;
