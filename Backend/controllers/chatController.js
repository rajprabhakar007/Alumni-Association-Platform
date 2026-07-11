import mongoose from "mongoose";
import Chat from "../models/chat.js";
import Connection from "../models/connection.js";
import Message from "../models/message.js";
import User from "../models/user.js";
import { createNotification } from "./notificationController.js";

const userSelect = "name email profilePicture role";

const chatPopulate = [
  { path: "members", select: userSelect },
  { path: "admin", select: userSelect },
  {
    path: "latestMessage",
    populate: { path: "sender", select: userSelect },
  },
];

const messagePopulate = [
  { path: "sender", select: userSelect },
  { path: "readBy.user", select: userSelect },
];

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const sendError = (res, error) => {
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message,
  });
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getUniqueIds = (ids) => [...new Set(ids.map((id) => id.toString()))];

const buildDirectKey = (userId, participantId) =>
  [userId.toString(), participantId.toString()].sort().join(":");

const hasAcceptedConnection = async (userId, participantId) =>
  Boolean(
    await Connection.exists({
      status: "accepted",
      $or: [
        { requester: userId, recipient: participantId },
        { requester: participantId, recipient: userId },
      ],
    })
  );

const getDirectChatPartnerId = (chat, currentUserId) =>
  chat.members
    .map((member) => (member._id || member).toString())
    .find((memberId) => memberId !== currentUserId.toString());

const getPagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 30, 1), 100);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const isChatMember = async (chatId, userId) => {
  if (!isValidObjectId(chatId)) {
    return false;
  }

  return Chat.exists({
    _id: chatId,
    members: userId,
  });
};

export const emitChatEvents = (io, chat, message) => {
  if (!io || !chat) {
    return;
  }

  const chatId = chat._id.toString();
  const memberIds = chat.members.map((member) =>
    (member._id || member).toString()
  );

  if (message) {
    io.to(`chat:${chatId}`).emit("message:new", {
      chatId,
      message,
    });
  }

  memberIds.forEach((memberId) => {
    io.to(`user:${memberId}`).emit("chat:updated", {
      chat,
    });
  });
};

export const notifyMessageRecipients = async (io, chat, message) => {
  if (!chat || !message) {
    return;
  }

  const senderId = (message.sender?._id || message.sender).toString();
  const senderName = message.sender?.name || "Someone";
  const memberIds = chat.members.map((member) =>
    (member._id || member).toString()
  );

  await Promise.all(
    memberIds
      .filter((memberId) => memberId !== senderId)
      .map((memberId) =>
        createNotification(
          {
            recipient: memberId,
            sender: senderId,
            type: "message",
            title: "New message",
            message: `${senderName} sent you a message.`,
            chat: chat._id,
          },
          io,
        ),
      ),
  );
};

export const createMessageForChat = async ({
  chatId,
  senderId,
  content = "",
  attachments = [],
}) => {
  if (!isValidObjectId(chatId)) {
    throw createError(400, "Invalid chat id.");
  }

  const chat = await Chat.findOne({
    _id: chatId,
    members: senderId,
  });

  if (!chat) {
    throw createError(404, "Chat not found.");
  }

  if (!chat.isGroupChat) {
    const participantId = getDirectChatPartnerId(chat, senderId);

    if (!participantId) {
      throw createError(400, "Direct chat participant not found.");
    }

    const canSendDirectMessage = await hasAcceptedConnection(
      senderId,
      participantId
    );

    if (!canSendDirectMessage) {
      throw createError(403, "You two are not connected anymore.");
    }
  }

  const cleanContent = typeof content === "string" ? content.trim() : "";
  const cleanAttachments = Array.isArray(attachments) ? attachments : [];

  if (!cleanContent && cleanAttachments.length === 0) {
    throw createError(400, "Message content or attachment is required.");
  }

  const message = await Message.create({
    chat: chat._id,
    sender: senderId,
    content: cleanContent,
    attachments: cleanAttachments,
    readBy: [{ user: senderId }],
  });

  chat.latestMessage = message._id;
  await chat.save();

  const populatedMessage = await Message.findById(message._id).populate(
    messagePopulate
  );
  const populatedChat = await Chat.findById(chat._id).populate(chatPopulate);

  return {
    chat: populatedChat,
    message: populatedMessage,
  };
};

export const createDirectChat = async (req, res) => {
  try {
    const { participantId } = req.body;
    const currentUserId = req.user.id;

    if (!participantId || !isValidObjectId(participantId)) {
      throw createError(400, "Valid participantId is required.");
    }

    if (participantId.toString() === currentUserId.toString()) {
      throw createError(400, "You cannot create a chat with yourself.");
    }

    const participant = await User.findById(participantId).select("_id");

    if (!participant) {
      throw createError(404, "Participant not found.");
    }

    const directKey = buildDirectKey(currentUserId, participantId);

    let chat = await Chat.findOne({ directKey }).populate(chatPopulate);

    if (chat) {
      return res.status(200).json({
        success: true,
        message: "Chat already exists.",
        chat,
      });
    }

    const canCreateChat = await hasAcceptedConnection(
      currentUserId,
      participantId
    );

    if (!canCreateChat) {
      throw createError(403, "You need to be connected before starting a conversation.");
    }

    chat = await Chat.create({
      members: [currentUserId, participantId],
      directKey,
    });

    const populatedChat = await Chat.findById(chat._id).populate(chatPopulate);

    res.status(201).json({
      success: true,
      message: "Chat created successfully.",
      chat: populatedChat,
    });
  } catch (error) {
    if (error.code === 11000) {
      const directKey = buildDirectKey(req.user.id, req.body.participantId);
      const chat = await Chat.findOne({ directKey }).populate(chatPopulate);

      return res.status(200).json({
        success: true,
        message: "Chat already exists.",
        chat,
      });
    }

    sendError(res, error);
  }
};

export const createGroupChat = async (req, res) => {
  try {
    const { chatName, name } = req.body;
    const requestedMemberIds = req.body.memberIds || req.body.participantIds || [];
    const groupName = (chatName || name || "").trim();

    if (!groupName) {
      throw createError(400, "Group chat name is required.");
    }

    if (!Array.isArray(requestedMemberIds)) {
      throw createError(400, "memberIds must be an array.");
    }

    const memberIds = getUniqueIds([req.user.id, ...requestedMemberIds]);

    if (memberIds.some((memberId) => !isValidObjectId(memberId))) {
      throw createError(400, "Every member id must be valid.");
    }

    if (memberIds.length < 3) {
      throw createError(400, "A group chat needs at least 3 members.");
    }

    const existingUsers = await User.find({
      _id: { $in: memberIds },
    }).select("_id");

    if (existingUsers.length !== memberIds.length) {
      throw createError(404, "One or more members were not found.");
    }

    const chat = await Chat.create({
      members: memberIds,
      isGroupChat: true,
      chatName: groupName,
      admin: req.user.id,
    });

    const populatedChat = await Chat.findById(chat._id).populate(chatPopulate);

    res.status(201).json({
      success: true,
      message: "Group chat created successfully.",
      chat: populatedChat,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      members: req.user.id,
    })
      .sort({ updatedAt: -1 })
      .populate(chatPopulate);

    res.status(200).json({
      success: true,
      chats,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getUnreadMessageCount = async (req, res) => {
  try {
    const chats = await Chat.find({ members: req.user.id }).select("_id");
    const chatIds = chats.map((chat) => chat._id);
    const unreadCount = chatIds.length
      ? await Message.countDocuments({
        chat: { $in: chatIds },
        sender: { $ne: req.user.id },
        "readBy.user": { $ne: req.user.id },
      })
      : 0;

    res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getChatById = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!isValidObjectId(chatId)) {
      throw createError(400, "Invalid chat id.");
    }

    const chat = await Chat.findOne({
      _id: chatId,
      members: req.user.id,
    }).populate(chatPopulate);

    if (!chat) {
      throw createError(404, "Chat not found.");
    }

    res.status(200).json({
      success: true,
      chat,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!isValidObjectId(chatId)) {
      throw createError(400, "Invalid chat id.");
    }

    const chat = await Chat.findOne({
      _id: chatId,
      members: req.user.id,
    }).select("_id");

    if (!chat) {
      throw createError(404, "Chat not found.");
    }

    const { page, limit, skip } = getPagination(req.query);
    const totalMessages = await Message.countDocuments({ chat: chat._id });
    const messages = await Message.find({ chat: chat._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(messagePopulate);

    res.status(200).json({
      success: true,
      messages: messages.reverse(),
      pagination: {
        page,
        limit,
        totalMessages,
        totalPages: Math.ceil(totalMessages / limit),
      },
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { chat, message } = await createMessageForChat({
      chatId: req.params.chatId,
      senderId: req.user.id,
      content: req.body.content,
      attachments: req.body.attachments,
    });

    const io = req.app.get("io");

    emitChatEvents(io, chat, message);
    await notifyMessageRecipients(io, chat, message);

    res.status(201).json({
      success: true,
      message,
      chat,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const markChatAsRead = async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!isValidObjectId(chatId)) {
      throw createError(400, "Invalid chat id.");
    }

    const chat = await Chat.findOne({
      _id: chatId,
      members: req.user.id,
    }).select("_id");

    if (!chat) {
      throw createError(404, "Chat not found.");
    }

    await Message.updateMany(
      {
        chat: chat._id,
        "readBy.user": { $ne: req.user.id },
      },
      {
        $push: {
          readBy: {
            user: req.user.id,
            readAt: new Date(),
          },
        },
      }
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`chat:${chatId}`).emit("messages:read", {
        chatId,
        userId: req.user.id,
      });
    }

    res.status(200).json({
      success: true,
      message: "Chat marked as read.",
    });
  } catch (error) {
    sendError(res, error);
  }
};

export default {
  createDirectChat,
  createGroupChat,
  getMyChats,
  getChatById,
  getChatMessages,
  sendMessage,
  notifyMessageRecipients,
  markChatAsRead,
};
