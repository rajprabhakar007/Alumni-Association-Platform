import jwt from "jsonwebtoken";
import Notification from "../models/notification.js";
import { jwtSecret } from "../config/jwt.js";

const userSelect = "name email role profilePicture";
const clients = new Map();

const sendError = (res, error) => {
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

const parseCookies = (cookieHeader = "") =>
  cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .filter(Boolean)
    .reduce((cookies, cookie) => {
      const separatorIndex = cookie.indexOf("=");

      if (separatorIndex === -1) return cookies;

      const key = cookie.slice(0, separatorIndex);
      const value = decodeURIComponent(cookie.slice(separatorIndex + 1));
      cookies[key] = value;
      return cookies;
    }, {});

const writeEvent = (res, event, data) => {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
};

const addClient = (userId, res) => {
  const key = userId.toString();
  const userClients = clients.get(key) || new Set();
  userClients.add(res);
  clients.set(key, userClients);

  return () => {
    userClients.delete(res);
    if (userClients.size === 0) clients.delete(key);
  };
};

const populateNotification = (query) =>
  query
    .populate("sender", userSelect)
    .populate("recipient", userSelect)
    .populate({
      path: "job",
      populate: { path: "postedByUser", select: userSelect },
    })
    .populate({
      path: "connection",
      populate: [
        { path: "requester", select: userSelect },
        { path: "recipient", select: userSelect },
      ],
    })
    .populate({
      path: "chat",
      populate: [
        { path: "members", select: userSelect },
        {
          path: "latestMessage",
          populate: { path: "sender", select: userSelect },
        },
      ],
    });

export const emitNotificationToUser = (userId, notification) => {
  const userClients = clients.get(userId.toString());

  if (userClients) {
    userClients.forEach((res) => {
      writeEvent(res, "notification", notification);
    });
  }
};

export const createNotification = async (payload, io = null) => {
  const notification = await Notification.create(payload);
  const populatedNotification = await populateNotification(
    Notification.findById(notification._id),
  );

  emitNotificationToUser(populatedNotification.recipient._id, populatedNotification);

  if (io) {
    io.to(`user:${populatedNotification.recipient._id}`).emit(
      "notification:new",
      populatedNotification,
    );
  }

  return populatedNotification;
};

export const getMyNotifications = async (req, res) => {
  try {
    const notifications = await populateNotification(
      Notification.find({ recipient: req.user.id }).sort({ createdAt: -1 }),
    );
    const unreadCount = await Notification.countDocuments({
      recipient: req.user.id,
      read: false,
    });

    res.json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getUnreadNotificationCount = async (req, res) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: req.user.id,
      read: false,
    });

    res.json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await populateNotification(
      Notification.findOneAndUpdate(
        {
          _id: req.params.notificationId,
          recipient: req.user.id,
        },
        { read: true },
        { new: true },
      ),
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    res.json({
      success: true,
      notification,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, read: false },
      { read: true },
    );

    res.json({
      success: true,
      message: "Notifications marked as read.",
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const streamNotifications = async (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies.accessToken;

  if (!token) {
    return res.status(401).end();
  }

  let decoded;

  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return res.status(403).end();
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  writeEvent(res, "ready", { success: true });

  const cleanup = addClient(decoded.id, res);
  const heartbeat = setInterval(() => {
    writeEvent(res, "heartbeat", { at: Date.now() });
  }, 30000);

  req.on("close", () => {
    clearInterval(heartbeat);
    cleanup();
  });
};

export default {
  createNotification,
  emitNotificationToUser,
  getMyNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  streamNotifications,
};
