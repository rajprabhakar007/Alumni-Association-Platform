import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import http from "http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { registerChatSocketHandlers } from "./controllers/chatSocketController.js";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import connectionRoutes from "./routes/connectionRoutes.js";
import donationRoutes from "./routes/donationRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import mentorRoutes from "./routes/mentorRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import platformRoutes from "./routes/platformRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import storyRoutes from "./routes/storyRoutes.js";
import userRoutes from "./routes/userRoutes.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const mongoUrl = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/almaconnect";
const port = process.env.PORT || 8080;

app.set("trust proxy", 1);

const io = new Server(server, {
  cors: {
    origin: clientOrigin,
    credentials: true,
  },
});

const connectDb = async () => {
  await mongoose.connect(mongoUrl);
};

connectDb()
  .then(() => {
    console.log("db connected");
  })
  .catch((err) => {
    console.log(err.message);
  });

app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
app.set("io", io);
registerChatSocketHandlers(io);

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "EchoAlma API is running." });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/profiles", profileRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/connections", connectionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/mentors", mentorRoutes);
app.use("/api/platform", platformRoutes);
app.use("/api/stories", storyRoutes);

server.listen(port, () => {
  console.log(`app is running on ${port}`);
});
