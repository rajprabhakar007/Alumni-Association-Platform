import mongoose from "mongoose";
import Connection from "../models/connection.js";
import User from "../models/user.js";
import { createNotification } from "./notificationController.js";

const userSelect = "name email role profilePicture";

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const sendError = (res, error) => {
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getConnectionQuery = (userId, targetUserId) => ({
  $or: [
    { requester: userId, recipient: targetUserId },
    { requester: targetUserId, recipient: userId },
  ],
});

const populateConnection = (query) =>
  query.populate("requester", userSelect).populate("recipient", userSelect);

export const sendConnectionRequest = async (req, res) => {
  try {
    const requesterId = req.user.id;
    const { userId: recipientId } = req.params;

    if (!isValidObjectId(recipientId)) {
      throw createError(400, "Valid user id is required.");
    }

    if (requesterId.toString() === recipientId.toString()) {
      throw createError(400, "You cannot connect with yourself.");
    }

    const recipient = await User.findById(recipientId).select("_id");

    if (!recipient) {
      throw createError(404, "User not found.");
    }

    const existingConnection = await populateConnection(
      Connection.findOne(getConnectionQuery(requesterId, recipientId)),
    );

    if (existingConnection) {
      return res.status(200).json({
        success: true,
        message: "Connection already exists.",
        connection: existingConnection,
      });
    }

    const connection = await Connection.create({
      requester: requesterId,
      recipient: recipientId,
      status: "pending",
    });

    const populatedConnection = await populateConnection(
      Connection.findById(connection._id),
    );
    const requesterName = populatedConnection.requester?.name || "A user";

    await createNotification(
      {
        recipient: populatedConnection.recipient._id,
        sender: populatedConnection.requester._id,
        type: "connection_request",
        title: "New connection request",
        message: `${requesterName} sent you a connection request.`,
        connection: populatedConnection._id,
      },
      req.app.get("io"),
    );

    res.status(201).json({
      success: true,
      message: "Connection request sent.",
      connection: populatedConnection,
    });
  } catch (error) {
    if (error.code === 11000) {
      const connection = await populateConnection(
        Connection.findOne(getConnectionQuery(req.user.id, req.params.userId)),
      );

      return res.status(200).json({
        success: true,
        message: "Connection already exists.",
        connection,
      });
    }

    sendError(res, error);
  }
};

export const acceptConnectionRequest = async (req, res) => {
  try {
    const connection = await populateConnection(
      Connection.findOneAndUpdate(
        {
          _id: req.params.connectionId,
          recipient: req.user.id,
          status: "pending",
        },
        { status: "accepted" },
        { new: true },
      ),
    );

    if (!connection) {
      throw createError(404, "Pending connection request not found.");
    }
    const recipientName = connection.recipient?.name || "A user";

    await createNotification(
      {
        recipient: connection.requester._id,
        sender: connection.recipient._id,
        type: "connection_accepted",
        title: "Connection accepted",
        message: `${recipientName} accepted your connection request.`,
        connection: connection._id,
      },
      req.app.get("io"),
    );

    res.json({
      success: true,
      message: "Connection accepted.",
      connection,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const rejectConnectionRequest = async (req, res) => {
  try {
    const connection = await populateConnection(
      Connection.findOneAndUpdate(
        {
          _id: req.params.connectionId,
          recipient: req.user.id,
          status: "pending",
        },
        { status: "rejected" },
        { new: true },
      ),
    );

    if (!connection) {
      throw createError(404, "Pending connection request not found.");
    }
    const recipientName = connection.recipient?.name || "A user";

    await createNotification(
      {
        recipient: connection.requester._id,
        sender: connection.recipient._id,
        type: "connection_rejected",
        title: "Connection request rejected",
        message: `${recipientName} rejected your connection request.`,
        connection: connection._id,
      },
      req.app.get("io"),
    );

    res.json({
      success: true,
      message: "Connection rejected.",
      connection,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const removeConnection = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
      throw createError(400, "Valid user id is required.");
    }

    const connection = await Connection.findOneAndDelete(
      getConnectionQuery(req.user.id, userId),
    );

    if (!connection) {
      throw createError(404, "Connection not found.");
    }

    res.json({
      success: true,
      message: "Connection removed.",
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyConnections = async (req, res) => {
  try {
    const connections = await populateConnection(
      Connection.find({
        $or: [{ requester: req.user.id }, { recipient: req.user.id }],
        status: "accepted",
      }).sort({ updatedAt: -1 }),
    );

    res.json({
      success: true,
      connections,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getConnectionStatus = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
      throw createError(400, "Valid user id is required.");
    }

    const connection = await Connection.findOne(
      getConnectionQuery(req.user.id, userId),
    );

    res.json({
      success: true,
      status: connection?.status || "none",
      direction:
        connection?.requester?.toString() === req.user.id.toString()
          ? "outgoing"
          : connection
            ? "incoming"
            : "none",
      connection,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getConnectionStatuses = async (req, res) => {
  try {
    const connections = await Connection.find({
      $or: [{ requester: req.user.id }, { recipient: req.user.id }],
    });

    const statuses = {};

    connections.forEach((connection) => {
      const requesterId = connection.requester.toString();
      const recipientId = connection.recipient.toString();
      const otherUserId = requesterId === req.user.id.toString() ? recipientId : requesterId;

      statuses[otherUserId] = {
        status: connection.status,
        direction: requesterId === req.user.id.toString() ? "outgoing" : "incoming",
        connectionId: connection._id,
      };
    });

    res.json({
      success: true,
      statuses,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export default {
  sendConnectionRequest,
  acceptConnectionRequest,
  rejectConnectionRequest,
  removeConnection,
  getMyConnections,
  getConnectionStatus,
  getConnectionStatuses,
};
