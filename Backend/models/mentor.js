import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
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
    description: {
      type: String,
      trim: true,
      default: "",
    },
    durationMinutes: {
      type: Number,
      min: 0,
      default: 30,
    },
    price: {
      type: Number,
      min: 0,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const socialLinksSchema = new mongoose.Schema(
  {
    linkedin: {
      type: String,
      trim: true,
      default: "",
    },
    portfolio: {
      type: String,
      trim: true,
      default: "",
    },
    introVideo: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const mentorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    profileSlug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Profile link can use lowercase letters, numbers, and hyphens only."],
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Non-binary", "Prefer not to say"],
      required: true,
    },
    headline: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    currentRole: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    experienceYears: {
      type: Number,
      required: true,
      min: 0,
      max: 60,
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    about: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200,
    },
    topics: [
      {
        type: String,
        trim: true,
      },
    ],
    skills: [
      {
        type: String,
        trim: true,
      },
    ],
    languages: [
      {
        type: String,
        trim: true,
      },
    ],
    education: {
      type: String,
      trim: true,
      default: "",
    },
    achievements: {
      type: String,
      trim: true,
      default: "",
    },
    availabilityNote: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    responseTime: {
      type: String,
      enum: ["Within 12 hours", "Within 24 hours", "Within 2 days", "Within a week"],
      default: "Within 24 hours",
    },
    profileImageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    coverImageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    services: {
      type: [serviceSchema],
      validate: {
        validator: (services) => Array.isArray(services) && services.some((service) => service.isActive),
        message: "At least one active mentoring service is required.",
      },
      default: [],
    },
    socialLinks: {
      type: socialLinksSchema,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

mentorSchema.index({ status: 1, topics: 1 });

const Mentor = mongoose.models.Mentor || mongoose.model("Mentor", mentorSchema);

export default Mentor;
