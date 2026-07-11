import mongoose from "mongoose";
import Event from "../models/event.js";
import User from "../models/user.js";

const userSelect = "name email role profilePicture";
const allowedRegistrantRoles = new Set(["student", "alumni"]);

const sendError = (res, error) => {
  const statusCode = error.name === "ValidationError" ? 400 : error.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateEvent = (query) =>
  query
    .populate("createdBy", userSelect)
    .populate("registrations.user", userSelect);

const isSameId = (left, right) =>
  left && right && left.toString() === right.toString();

const hasRegistration = (registrations = [], userId) =>
  registrations.some((registration) => isSameId(registration.user?._id || registration.user, userId));

const getCurrentUser = async (req) =>
  User.findById(req.user?.id).select("name email role profilePicture");

const assignIfPresent = (target, source, key) => {
  if (source[key] !== undefined) {
    target[key] = source[key];
  }
};

export const authorizeEventCreator = async (req, res, next) => {
  try {
    const currentUser = await getCurrentUser(req);

    if (currentUser?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can create events.",
      });
    }

    req.currentUser = currentUser;
    return next();
  } catch (error) {
    return sendError(res, error);
  }
};

export const authorizeEventManager = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    if (!isObjectId(eventId)) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    const [currentUser, event] = await Promise.all([
      getCurrentUser(req),
      Event.findById(eventId),
    ]);

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    if (currentUser?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can manage events.",
      });
    }

    req.currentUser = currentUser;
    req.event = event;
    return next();
  } catch (error) {
    return sendError(res, error);
  }
};

export const getEvents = async (req, res) => {
  try {
    const events = await populateEvent(Event.find().sort({ date: 1, createdAt: -1 }));
    res.json({ success: true, events });
  } catch (error) {
    sendError(res, error);
  }
};

export const getEventById = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!isObjectId(eventId)) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    const event = await populateEvent(Event.findById(eventId));

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    res.json({ success: true, event });
  } catch (error) {
    sendError(res, error);
  }
};

export const createEvent = async (req, res) => {
  try {
    const event = await Event.create({
      title: req.body.title,
      date: req.body.date,
      time: req.body.time,
      location: req.body.location,
      format: req.body.format,
      type: req.body.type,
      category: req.body.category,
      seats: Number(req.body.seats),
      description: req.body.description,
      imageUrl: req.file?.path || "",
      createdBy: req.currentUser._id,
    });

    const savedEvent = await populateEvent(Event.findById(event._id));
    res.status(201).json({ success: true, event: savedEvent });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateEvent = async (req, res) => {
  try {
    const event = req.event;

    ["title", "date", "time", "location", "format", "type", "category", "description"].forEach((key) => {
      assignIfPresent(event, req.body, key);
    });

    if (req.body.seats !== undefined) {
      event.seats = Number(req.body.seats);
    }

    if (req.file?.path) {
      event.imageUrl = req.file.path;
    }

    await event.save();

    const updatedEvent = await populateEvent(Event.findById(event._id));

    res.json({
      success: true,
      message: "Event updated successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteEvent = async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.event._id);

    res.json({
      success: true,
      message: "Event deleted successfully.",
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getRegisteredEvents = async (req, res) => {
  try {
    const events = await populateEvent(
      Event.find({ "registrations.user": req.user.id }).sort({ date: 1, createdAt: -1 }),
    );

    res.json({ success: true, events });
  } catch (error) {
    sendError(res, error);
  }
};

export const getEventRegistrations = async (req, res) => {
  try {
    const event = await populateEvent(Event.findById(req.event._id));

    res.json({
      success: true,
      registrations: event?.registrations || [],
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!isObjectId(eventId)) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    const currentUser = await getCurrentUser(req);

    if (!allowedRegistrantRoles.has(currentUser?.role)) {
      return res.status(403).json({
        success: false,
        message: "Only students and alumni can register for events.",
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    if (event.type === "past") {
      return res.status(400).json({
        success: false,
        message: "Past events are closed for registration.",
      });
    }

    if (!hasRegistration(event.registrations, req.user.id)) {
      if (event.registrations.length >= event.seats) {
        return res.status(400).json({
          success: false,
          message: "This event is full.",
        });
      }

      event.registrations.push({
        user: req.user.id,
        name: currentUser?.name || "",
      });
      await event.save();
    }

    const registeredEvent = await populateEvent(Event.findById(event._id));

    res.json({
      success: true,
      message: "Event registration saved.",
      event: registeredEvent,
    });
  } catch (error) {
    sendError(res, error);
  }
};
