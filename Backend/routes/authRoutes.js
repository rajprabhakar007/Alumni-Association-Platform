import express from "express";
import authController from "../controllers/authController.js";
import auth from "../middlewares/auth.js";
import upload from "../middlewares/upload.js";

const {
  createUser,
  loginUser,
  logoutUser,
  refreshToken,
  fetchUserDetails,
} = authController;

const router = express.Router();

// Fetch logged-in user's details
router.get("/fetchUserDetails", auth, fetchUserDetails);

// Register new user with profile & banner images
router.post(
  "/register",
  upload.fields([
    { name: "profilePicture", maxCount: 1 },
  ]),
  createUser
);

// Login
router.post("/login", loginUser);

// Logout
router.post("/logout", logoutUser);

// Refresh Access Token
router.post("/refresh", refreshToken);

export default router;
