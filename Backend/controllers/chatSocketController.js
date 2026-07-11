import jwt from "jsonwebtoken";
import {
  createMessageForChat,
  emitChatEvents,
  isChatMember,
  notifyMessageRecipients,
} from "./chatController.js";
import { jwtSecret } from "../config/jwt.js";

const parseCookies = (cookieHeader = "") =>
  cookieHeader
    .split(";")
    .map((cookie) => cookie.trim())
    .filter(Boolean)
    .reduce((cookies, cookie) => {
      const separatorIndex = cookie.indexOf("=");

      if (separatorIndex === -1) {
        return cookies;
      }

      const key = cookie.slice(0, separatorIndex);
      const value = decodeURIComponent(cookie.slice(separatorIndex + 1));
      cookies[key] = value;
      return cookies;
    }, {});

const getSocketToken = (socket) => {
  const authToken = socket.handshake.auth?.token;

  if (authToken) {
    return authToken;
  }

  const cookies = parseCookies(socket.handshake.headers.cookie);
  return cookies.accessToken;
};

export const registerChatSocketHandlers = (io) => {
  io.use((socket, next) => {
    const token = getSocketToken(socket);

    if (!token) {
      return next(new Error("Unauthorized"));
    }

    try {
      const decoded = jwt.verify(token, jwtSecret);
      socket.user = decoded;
      next();
    } catch (error) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);

    socket.on("chat:join", async ({ chatId } = {}, callback) => {
      try {
        const member = await isChatMember(chatId, userId);

        if (!member) {
          throw new Error("Chat not found.");
        }

        socket.join(`chat:${chatId}`);
        callback?.({ success: true });
      } catch (error) {
        callback?.({ success: false, message: error.message });
      }
    });

    socket.on("chat:leave", ({ chatId } = {}, callback) => {
      if (chatId) {
        socket.leave(`chat:${chatId}`);
      }

      callback?.({ success: true });
    });

    socket.on("typing:start", async ({ chatId } = {}) => {
      const member = await isChatMember(chatId, userId);

      if (member) {
        socket.to(`chat:${chatId}`).emit("typing:start", {
          chatId,
          userId,
        });
      }
    });

    socket.on("typing:stop", async ({ chatId } = {}) => {
      const member = await isChatMember(chatId, userId);

      if (member) {
        socket.to(`chat:${chatId}`).emit("typing:stop", {
          chatId,
          userId,
        });
      }
    });

    socket.on("message:send", async (payload = {}, callback) => {
      try {
        const { chat, message } = await createMessageForChat({
          chatId: payload.chatId,
          senderId: userId,
          content: payload.content,
          attachments: payload.attachments,
        });

        emitChatEvents(io, chat, message);
        await notifyMessageRecipients(io, chat, message);
        callback?.({ success: true, message, chat });
      } catch (error) {
        callback?.({ success: false, message: error.message });
      }
    });
  });
};
