import express from "express";
import {
  applyToJob,
  authorizeJobPoster,
  authorizeJobManager,
  createJob,
  deleteJob,
  getAppliedJobs,
  getJobApplicants,
  getJobById,
  getJobs,
  requestJobReferral,
  updateJob,
} from "../controllers/jobController.js";
import authenticateJWT from "../middlewares/auth.js";
import { imageUpload } from "../middlewares/upload.js";

const router = express.Router();

router.get("/", getJobs);
router.get("/applied/me", authenticateJWT, getAppliedJobs);
router.get("/:jobId", getJobById);
router.get("/:jobId/applicants", authenticateJWT, authorizeJobManager, getJobApplicants);
router.post("/", authenticateJWT, authorizeJobPoster, imageUpload.single("image"), createJob);
router.patch("/:jobId", authenticateJWT, authorizeJobManager, imageUpload.single("image"), updateJob);
router.delete("/:jobId", authenticateJWT, authorizeJobManager, deleteJob);
router.post("/:jobId/apply", authenticateJWT, applyToJob);
router.post("/:jobId/referral", authenticateJWT, requestJobReferral);

export default router;
