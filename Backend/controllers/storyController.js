import mongoose from "mongoose";
import Story from "../models/story.js";
import User from "../models/user.js";

const userSelect = "name email role profilePicture";
const storyTypes = new Set(["alumni", "college"]);

const sendError = (res, error) => {
  const statusCode = error.name === "ValidationError" ? 400 : error.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateStory = (query) => query.populate("submittedBy", userSelect);

const getCurrentUser = async (req) => User.findById(req.user?.id).select(userSelect);

const assignIfPresent = (target, source, key) => {
  if (source[key] !== undefined) {
    target[key] = source[key];
  }
};

const normalizeType = (value) => String(value || "alumni").trim().toLowerCase();

const parseDateValue = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const buildStoryPayload = (req) => {
  const payload = {};
  const textFields = [
    "title",
    "impact",
    "description",
    "name",
    "batch",
    "branch",
    "currentRole",
    "company",
    "achievementName",
    "category",
    "organizer",
    "status",
  ];

  textFields.forEach((key) => assignIfPresent(payload, req.body, key));

  if (req.body.storyType !== undefined) {
    payload.storyType = normalizeType(req.body.storyType);
  }

  if (payload.storyType && !storyTypes.has(payload.storyType)) {
    throw createError(400, "Story type must be alumni or college.");
  }

  if (req.body.publishedAt !== undefined) {
    const publishedAt = parseDateValue(req.body.publishedAt);

    if (publishedAt === undefined) {
      throw createError(400, "Published date is invalid.");
    }

    payload.publishedAt = publishedAt;
  }

  if (req.body.achievementDate !== undefined) {
    const achievementDate = parseDateValue(req.body.achievementDate);

    if (achievementDate === undefined) {
      throw createError(400, "Achievement date is invalid.");
    }

    payload.achievementDate = achievementDate;
  }

  if (req.file?.path) {
    payload.imageUrl = req.file.path;
  }

  return payload;
};

export const authorizeStoryAdmin = async (req, res, next) => {
  try {
    const currentUser = await getCurrentUser(req);

    if (currentUser?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can manage success stories.",
      });
    }

    req.currentUser = currentUser;
    return next();
  } catch (error) {
    return sendError(res, error);
  }
};

export const getStories = async (req, res) => {
  try {
    const filter = { status: "published" };
    const storyType = normalizeType(req.query.type);

    if (req.query.type && storyTypes.has(storyType)) {
      filter.storyType = storyType;
    }

    const stories = await populateStory(
      Story.find(filter).sort({ publishedAt: -1, createdAt: -1 }),
    );

    res.json({ success: true, stories });
  } catch (error) {
    sendError(res, error);
  }
};

export const getStoryById = async (req, res) => {
  try {
    const { storyId } = req.params;

    if (!isObjectId(storyId)) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    const story = await populateStory(Story.findById(storyId));

    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    res.json({ success: true, story });
  } catch (error) {
    sendError(res, error);
  }
};

export const createStory = async (req, res) => {
  try {
    const payload = buildStoryPayload(req);

    if (!payload.imageUrl) {
      throw createError(400, "Please upload a story image.");
    }

    const createdStory = await Story.create({
      ...payload,
      storyType: payload.storyType || "alumni",
      submittedBy: req.currentUser?._id || req.user?.id || null,
    });
    const story = await populateStory(Story.findById(createdStory._id));

    res.status(201).json({ success: true, story });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateStory = async (req, res) => {
  try {
    const { storyId } = req.params;

    if (!isObjectId(storyId)) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    const story = await Story.findById(storyId);

    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    Object.assign(story, buildStoryPayload(req));
    await story.save();

    const updatedStory = await populateStory(Story.findById(story._id));

    res.json({ success: true, story: updatedStory });
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteStory = async (req, res) => {
  try {
    const { storyId } = req.params;

    if (!isObjectId(storyId)) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    const story = await Story.findByIdAndDelete(storyId);

    if (!story) {
      return res.status(404).json({ success: false, message: "Story not found." });
    }

    res.json({ success: true, message: "Story deleted successfully." });
  } catch (error) {
    sendError(res, error);
  }
};
