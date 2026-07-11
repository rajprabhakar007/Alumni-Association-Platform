import mongoose from "mongoose";
import { createNotification } from "./notificationController.js";
import Job from "../models/job.js";
import User from "../models/user.js";

const allowedPosterRoles = new Set(["alumni", "admin"]);

const sendError = (res, error) => {
  const statusCode = error.name === "ValidationError" ? 400 : error.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

const normalizeSkills = (skills) => {
  if (Array.isArray(skills)) {
    return skills
      .flatMap((skill) => String(skill).split(","))
      .map((skill) => skill.trim())
      .filter(Boolean);
  }

  return String(skills || "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
};

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const userSelect = "name email role profilePicture";

const populateJob = (query) =>
  query
    .populate("postedByUser", userSelect)
    .populate("applicants.user", userSelect)
    .populate("referralRequests.user", userSelect);

const isSameId = (left, right) =>
  left && right && left.toString() === right.toString();

const hasUserEntry = (entries = [], userId) =>
  entries.some((entry) => isSameId(entry.user?._id || entry.user, userId));

const getCurrentUser = async (req) =>
  User.findById(req.user?.id).select("name role");

const assignIfPresent = (target, source, key) => {
  if (source[key] !== undefined) {
    target[key] = source[key];
  }
};

export const authorizeJobPoster = async (req, res, next) => {
  try {
    const currentUser = await getCurrentUser(req);
    const currentRole = currentUser?.role?.toLowerCase();

    if (!allowedPosterRoles.has(currentRole)) {
      return res.status(403).json({
        success: false,
        message: "Only alumni and admins can post jobs.",
      });
    }

    req.currentUser = currentUser;
    return next();
  } catch (error) {
    return sendError(res, error);
  }
};

export const authorizeJobManager = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    if (!isObjectId(jobId)) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    const [currentUser, job] = await Promise.all([
      getCurrentUser(req),
      Job.findById(jobId),
    ]);
    const currentRole = currentUser?.role?.toLowerCase();
    const canManage = currentRole === "admin" || isSameId(job?.postedByUser, req.user.id);

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (!canManage) {
      return res.status(403).json({
        success: false,
        message: "Only the job poster or an admin can manage this job.",
      });
    }

    req.currentUser = currentUser;
    req.job = job;
    return next();
  } catch (error) {
    return sendError(res, error);
  }
};

export const getJobs = async (req, res) => {
  try {
    const jobs = await populateJob(Job.find().sort({ createdAt: -1 }));

    res.json({ success: true, jobs });
  } catch (error) {
    sendError(res, error);
  }
};

export const getJobById = async (req, res) => {
  try {
    const { jobId } = req.params;

    if (!isObjectId(jobId)) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    const job = await populateJob(Job.findById(jobId));

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    res.json({ success: true, job });
  } catch (error) {
    sendError(res, error);
  }
};

export const createJob = async (req, res) => {
  try {
    const currentUser = req.currentUser;

    const job = await Job.create({
      title: req.body.title,
      company: req.body.company,
      location: req.body.location,
      industry: req.body.industry,
      type: req.body.type,
      description: req.body.description,
      skills: normalizeSkills(req.body.skills),
      deadline: req.body.deadline || null,
      imageUrl: req.file?.path || "",
      postedBy: currentUser?.name || "EchoAlma member",
      postedByUser: currentUser?._id || null,
    });

    const savedJob = await job.populate("postedByUser", "name email role profilePicture");

    res.status(201).json({ success: true, job: savedJob });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateJob = async (req, res) => {
  try {
    const job = req.job;

    ["title", "company", "location", "industry", "type", "description"].forEach((key) => {
      assignIfPresent(job, req.body, key);
    });

    if (req.body.skills !== undefined) {
      job.skills = normalizeSkills(req.body.skills);
    }

    if (req.body.deadline !== undefined) {
      job.deadline = req.body.deadline || null;
    }

    if (req.file?.path) {
      job.imageUrl = req.file.path;
    }

    await job.save();

    const updatedJob = await populateJob(Job.findById(job._id));

    res.json({
      success: true,
      message: "Job updated successfully.",
      job: updatedJob,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteJob = async (req, res) => {
  try {
    await Job.findByIdAndDelete(req.job._id);

    res.json({
      success: true,
      message: "Job deleted successfully.",
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getAppliedJobs = async (req, res) => {
  try {
    const jobs = await populateJob(
      Job.find({ "applicants.user": req.user.id }).sort({ "applicants.appliedAt": -1 }),
    );

    res.json({ success: true, jobs });
  } catch (error) {
    sendError(res, error);
  }
};

export const getJobApplicants = async (req, res) => {
  try {
    const job = await populateJob(Job.findById(req.job._id));

    res.json({
      success: true,
      applicants: job?.applicants || [],
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const applyToJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const currentUser = await getCurrentUser(req);
    const currentRole = currentUser?.role?.toLowerCase();

    if (!isObjectId(jobId)) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (currentRole === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admins cannot apply for jobs.",
      });
    }

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (isSameId(job.postedByUser, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot apply for a job you posted.",
      });
    }

    if (!hasUserEntry(job.applicants, req.user.id)) {
      job.applicants.push({ user: req.user.id });
      await job.save();
    }

    const populatedJob = await populateJob(Job.findById(job._id));

    res.json({
      success: true,
      message: "Job application saved.",
      job: populatedJob,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const requestJobReferral = async (req, res) => {
  try {
    const { jobId } = req.params;
    const currentUser = await getCurrentUser(req);
    const currentRole = currentUser?.role?.toLowerCase();

    if (!isObjectId(jobId)) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (currentRole === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admins cannot request job referrals.",
      });
    }

    const job = await populateJob(Job.findById(jobId));

    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (isSameId(job.postedByUser?._id || job.postedByUser, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot request a referral for a job you posted.",
      });
    }

    if (job.postedByUser?.role !== "alumni") {
      return res.status(403).json({
        success: false,
        message: "Referral requests are available only for alumni-posted jobs.",
      });
    }

    if (!hasUserEntry(job.referralRequests, req.user.id)) {
      job.referralRequests.push({ user: req.user.id });
      await job.save();

      const sender = await User.findById(req.user.id).select("name");
      await createNotification(
        {
          recipient: job.postedByUser._id,
          sender: req.user.id,
          type: "job_referral_request",
          title: "Referral request",
          message: `${sender?.name || "A member"} requested a referral for ${job.title} at ${job.company}.`,
          job: job._id,
        },
        req.app.get("io"),
      );
    }

    const populatedJob = await populateJob(Job.findById(job._id));

    res.json({
      success: true,
      message: "Referral request sent.",
      job: populatedJob,
    });
  } catch (error) {
    sendError(res, error);
  }
};
