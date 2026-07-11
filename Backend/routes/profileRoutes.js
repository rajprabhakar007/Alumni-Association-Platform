import express from "express";
import authenticateJWT from "../middlewares/auth.js";
import upload from "../middlewares/upload.js";
import {
  createOrUpdateProfile,
  getMyProfile,
  getProfileByUserId,
  addEducation,
  updateEducation,
  deleteEducation,
  addExperience,
  updateExperience,
  deleteExperience,
  addProject,
  updateProject,
  deleteProject,
  uploadProfilePicture,
  deleteProfilePicture,
  uploadCoverPhoto,
  deleteCoverPhoto,
  uploadResume,
  deleteResume,
} from "../controllers/profileController.js";

const router = express.Router();

// Create or Update Profile
router.put("/", authenticateJWT, createOrUpdateProfile);

// Get Logged-in User Profile
router.get("/me", authenticateJWT, getMyProfile);

// Get Any User Profile
router.get("/:userId", getProfileByUserId);


// ================= Education =================

// Add Education
router.post("/education", authenticateJWT, addEducation);

// Update Education
router.patch(
  "/education/:educationId",
  authenticateJWT,
  updateEducation
);

// Delete Education
router.delete(
  "/education/:educationId",
  authenticateJWT,
  deleteEducation
);

// ================= Experience =================

// Add Experience
router.post(
  "/experience",
  authenticateJWT,
  addExperience
);

// Update Experience
router.patch(
  "/experience/:experienceId",
  authenticateJWT,
  updateExperience
);

// Delete Experience
router.delete(
  "/experience/:experienceId",
  authenticateJWT,
  deleteExperience
);

// ================= Projects =================

router.post(
    "/projects",
    authenticateJWT,
    addProject
);

router.patch(
    "/projects/:projectId",
    authenticateJWT,
    updateProject
);

router.delete(
    "/projects/:projectId",
    authenticateJWT,
    deleteProject
);

// ================= Media =================

router.post(
    "/profile-picture",
    authenticateJWT,
    upload.single("profilePicture"),
    uploadProfilePicture
);

router.delete(
    "/profile-picture",
    authenticateJWT,
    deleteProfilePicture
);

router.post(
    "/cover-photo",
    authenticateJWT,
    upload.single("coverPhoto"),
    uploadCoverPhoto
);

router.delete(
    "/cover-photo",
    authenticateJWT,
    deleteCoverPhoto
);

router.post(
    "/resume",
    authenticateJWT,
    upload.single("resume"),
    uploadResume
);

router.delete(
    "/resume",
    authenticateJWT,
    deleteResume
);

export default router;