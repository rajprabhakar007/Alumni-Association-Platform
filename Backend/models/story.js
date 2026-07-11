import mongoose from "mongoose";

const storySchema = new mongoose.Schema(
  {
    storyType: {
      type: String,
      enum: ["alumni", "college"],
      default: "alumni",
      required: true,
      lowercase: true,
      trim: true,
    },
    title: { type: String, required: true, trim: true },
    impact: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    imageUrl: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["published", "draft"],
      default: "published",
      trim: true,
    },
    publishedAt: { type: Date, default: Date.now },

    name: {
      type: String,
      trim: true,
      required() {
        return this.storyType === "alumni";
      },
    },
    batch: {
      type: String,
      trim: true,
      required() {
        return this.storyType === "alumni";
      },
    },
    branch: {
      type: String,
      trim: true,
      required() {
        return this.storyType === "alumni";
      },
    },
    currentRole: { type: String, trim: true, default: "" },
    company: { type: String, trim: true, default: "" },

    achievementName: {
      type: String,
      trim: true,
      required() {
        return this.storyType === "college";
      },
    },
    category: { type: String, trim: true, default: "" },
    organizer: { type: String, trim: true, default: "" },
    achievementDate: { type: Date, default: null },

    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);

storySchema.index({ storyType: 1, publishedAt: -1 });
storySchema.index({ status: 1, publishedAt: -1 });

export default mongoose.models.Story || mongoose.model("Story", storySchema);
