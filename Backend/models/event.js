import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    time: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    format: { type: String, trim: true, default: "On campus" },
    type: { type: String, enum: ["upcoming", "past"], default: "upcoming" },
    category: { type: String, trim: true, default: "General" },
    seats: { type: Number, required: true, min: 1 },
    description: { type: String, required: true, trim: true },
    imageUrl: { type: String, trim: true, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    registrations: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        name: { type: String, trim: true, default: "" },
        registeredAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

eventSchema.index({ date: 1, createdAt: -1 });
eventSchema.index({ "registrations.user": 1, date: 1 });

export default mongoose.models.Event || mongoose.model("Event", eventSchema);
