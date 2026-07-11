import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    industry: { type: String, trim: true, default: "" },
    type: {
      type: String,
      enum: ["Full-time", "Internship", "Part-time", "Contract"],
      default: "Full-time",
    },
    description: { type: String, required: true, trim: true },
    skills: [{ type: String, trim: true }],
    imageUrl: { type: String, trim: true, default: "" },
    deadline: { type: Date, default: null },
    postedBy: { type: String, trim: true, default: "EchoAlma member" },
    postedByUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    applicants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        appliedAt: { type: Date, default: Date.now },
      },
    ],
    referralRequests: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        requestedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

jobSchema.index({ "applicants.user": 1, createdAt: -1 });

export default mongoose.models.Job || mongoose.model("Job", jobSchema);
