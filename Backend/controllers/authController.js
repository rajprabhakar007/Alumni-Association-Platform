import User from '../models/user.js';
import jwt from 'jsonwebtoken';
import bcrypt from "bcrypt";
import { jwtSecret } from "../config/jwt.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
  path: "/",
};

const createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Get Cloudinary image URLs from Multer
    const profilePicture = req.files?.profilePicture?.[0]?.path || "";

    // Check if email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "Email already exists",
      });
    }

    // Allow only student or alumni during registration
    if (!["student", "alumni"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role,
      profilePicture,
    });

    await user.save();

    // Generate JWT tokens
    const accessToken = jwt.sign(
      { id: user._id },
      jwtSecret,
      { expiresIn: "5m" }
    );

    const refreshToken = jwt.sign(
      { id: user._id },
      jwtSecret,
      { expiresIn: "7d" }
    );

    // Store tokens in cookies
    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 5 * 60 * 1000,
    });

    res.cookie("refreshToken", refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Return user details (excluding password)
    res.status(201).json({
      message: "User created successfully",
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const accessToken = jwt.sign(
      { id: user._id },
      jwtSecret,
      { expiresIn: "5m" }
    );

    const refreshToken = jwt.sign(
      { id: user._id },
      jwtSecret,
      { expiresIn: "7d" }
    );

    // Store tokens in cookies
    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 5 * 60 * 1000,
    });

    res.cookie("refreshToken", refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      message: "User login successful",
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: err.message,
    });
  }
};
//refresh token
const refreshToken = (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) {
    return res.status(401).json({ message: "No refresh token" });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    const accessToken = jwt.sign({ id: decoded.id }, jwtSecret, { expiresIn: '5m' });

    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 24 * 60 * 60 * 1000
    });

    res.status(200).json({ message: "Access token refreshed" });
  } catch (err) {
    res.status(403).json({ message: "Refresh token expired" });
  }
}

const logoutUser = (req, res) => {
  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);

  res.status(200).json({ message: "Logged out successfully" });
};

const fetchUserDetails = async (req, res) => {
  const user = await User.findById(req.user.id).select("-password");
  res.json(user);
}

export default { createUser, refreshToken, loginUser, logoutUser, fetchUserDetails };
