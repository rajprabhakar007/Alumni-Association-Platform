import crypto from "crypto";
import mongoose from "mongoose";
import Mentor from "../models/mentor.js";
import MentorReview from "../models/mentorReview.js";
import MentorSession from "../models/mentorSession.js";
import User from "../models/user.js";

const sendError = (res, error) => {
  const isDuplicate = error?.code === 11000;

  res.status(error.statusCode || (isDuplicate ? 409 : 500)).json({
    success: false,
    message: isDuplicate
      ? "This mentor profile link is already taken."
      : error.message || "Internal Server Error",
  });
};

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getRazorpayConfig = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY;
  const keySecret =
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.RAZORPAY_SECRET ||
    process.env.RAZORPAY_KEY_SECRET_KEY;

  if (!keyId || !keySecret) {
    throw createError("Razorpay keys are not configured.", 500);
  }

  return { keyId, keySecret };
};

const createRazorpayOrder = async ({ amount, currency, receipt, notes }) => {
  const { keyId, keySecret } = getRazorpayConfig();
  const credentials = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(amount * 100),
      currency,
      receipt,
      notes,
    }),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw createError(data.error?.description || "Unable to create Razorpay order.", 502);
  }

  return { keyId, order: data };
};

const toSlug = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const toList = (value) => {
  let items = value;

  if (typeof value === "string") {
    try {
      items = JSON.parse(value);
    } catch {
      items = value.split(",");
    }
  }

  if (!Array.isArray(items)) {
    items = String(items || "").split(",");
  }

  return items.map((item) => String(item).trim()).filter(Boolean);
};

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const normalizeKey = (value) => String(value || "").trim().toLowerCase();

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const parseJsonValue = (value, fallback) => {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const sanitizeServices = (services = []) => {
  const parsedServices = parseJsonValue(services, []);

  return (Array.isArray(parsedServices) ? parsedServices : [])
    .map((service) => ({
      title: String(service.title || "").trim(),
      type: service.type || "1:1 Call",
      description: String(service.description || "").trim(),
      durationMinutes: toNumber(service.durationMinutes, 30),
      price: toNumber(service.price, 0),
      isActive: Boolean(service.isActive),
    }))
    .filter((service) => service.title);
};

const populateMentor = (query) =>
  query.populate("user", "name email role profilePicture");

const requireAlumniUser = async (userId) => {
  const user = await User.findById(userId).select("-password");

  if (!user) {
    throw createError("User not found.", 404);
  }

  if (user.role !== "alumni") {
    throw createError("Only alumni can register as mentors right now.", 403);
  }

  return user;
};

const requireStudentUser = async (userId) => {
  const user = await User.findById(userId).select("-password");

  if (!user) {
    throw createError("User not found.", 404);
  }

  if (user.role !== "student") {
    throw createError("Only students can buy mentorship services.", 403);
  }

  return user;
};

const findActiveService = (mentor, serviceTitle) => {
  const normalizedTitle = normalizeKey(serviceTitle);
  const service = (mentor.services || []).find(
    (item) => item.isActive && normalizeKey(item.title) === normalizedTitle
  );

  if (!service) {
    throw createError("Selected mentor service is not available.", 404);
  }

  return service;
};

const completePastScheduledSessions = async (filter = {}) => {
  await MentorSession.updateMany(
    {
      ...filter,
      status: "scheduled",
      scheduledAt: { $lte: new Date() },
    },
    {
      $set: {
        status: "completed",
        attendanceStatus: "attended",
      },
    },
  );
};

const buildMentorStats = async (mentorId) => {
  await completePastScheduledSessions({ mentor: mentorId });

  const [sessions, reviews] = await Promise.all([
    MentorSession.find({ mentor: mentorId })
      .select("mentee menteeName menteeEmail status attendanceStatus")
      .lean(),
    MentorReview.find({ mentor: mentorId }).select("rating").lean(),
  ]);

  const completedSessions = sessions.filter((session) => session.status === "completed");
  const attendanceSessions = sessions.filter(
    (session) =>
      ["completed", "no-show"].includes(session.status) ||
      ["attended", "missed"].includes(session.attendanceStatus)
  );
  const attendedSessions = attendanceSessions.filter(
    (session) =>
      session.attendanceStatus === "attended" ||
      (session.status === "completed" && session.attendanceStatus !== "missed")
  );
  const uniqueMentees = new Set(
    completedSessions
      .map(
        (session) =>
          session.mentee?.toString() ||
          normalizeKey(session.menteeEmail) ||
          normalizeKey(session.menteeName)
      )
      .filter(Boolean)
  );
  const ratingTotal = reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0);

  return {
    sessionsBooked: sessions.length,
    sessionsCompleted: completedSessions.length,
    menteeEngagements: uniqueMentees.size,
    attendanceRate: attendanceSessions.length
      ? Math.round((attendedSessions.length / attendanceSessions.length) * 100)
      : 0,
    attendanceSamples: attendanceSessions.length,
    averageRating: reviews.length ? Math.round((ratingTotal / reviews.length) * 10) / 10 : 0,
    totalReviews: reviews.length,
  };
};

const getRecentReviews = async (mentorId, limit = 20) =>
  MentorReview.find({ mentor: mentorId })
    .sort({ reviewedAt: -1, createdAt: -1 })
    .limit(limit)
    .populate("reviewer", "name profilePicture")
    .lean();

const attachMentorStats = async (mentor, options = {}) => {
  if (!mentor) {
    return {
      mentor: null,
      reviews: [],
    };
  }

  const plainMentor = typeof mentor.toObject === "function" ? mentor.toObject() : mentor;
  const [stats, reviews] = await Promise.all([
    buildMentorStats(plainMentor._id),
    options.includeReviews ? getRecentReviews(plainMentor._id) : Promise.resolve([]),
  ]);

  return {
    mentor: {
      ...plainMentor,
      stats,
    },
    reviews,
  };
};

const getUploadedImagePath = (files, fieldName) => {
  const file = Array.isArray(files?.[fieldName]) ? files[fieldName][0] : null;
  return file?.path || "";
};

const buildMentorPayload = (req, existingMentor, user) => {
  const body = req.body || {};
  const firstName = String(body.firstName || "").trim();
  const lastName = String(body.lastName || "").trim();
  const profileSlug = toSlug(body.profileSlug);
  const services = sanitizeServices(body.services);
  const socialLinks = parseJsonValue(body.socialLinks, body.socialLinks || {});
  const profileImageUrl =
    getUploadedImagePath(req.files, "profileImage") ||
    String(body.profileImageUrl || existingMentor?.profileImageUrl || user?.profilePicture || "").trim();
  const coverImageUrl =
    getUploadedImagePath(req.files, "coverImage") ||
    String(body.coverImageUrl || existingMentor?.coverImageUrl || "").trim();

  if (!firstName || !lastName) {
    throw createError("First name and last name are required.");
  }

  if (!existingMentor && !profileSlug) {
    throw createError("Mentor profile link is required.");
  }

  if (existingMentor && profileSlug && profileSlug !== existingMentor.profileSlug) {
    throw createError("Profile link cannot be changed after mentor registration.", 409);
  }

  if (!body.gender) {
    throw createError("Gender is required.");
  }

  if (!String(body.headline || "").trim()) {
    throw createError("Mentor headline is required.");
  }

  if (!String(body.currentRole || "").trim() || !String(body.company || "").trim()) {
    throw createError("Current role and company are required.");
  }

  if (!String(body.about || "").trim()) {
    throw createError("About section is required.");
  }

  if (!String(body.availabilityNote || "").trim()) {
    throw createError("Availability is required.");
  }

  if (!services.some((service) => service.isActive)) {
    throw createError("Select at least one active mentoring service.");
  }

  const payload = {
    firstName,
    lastName,
    gender: body.gender,
    headline: String(body.headline || "").trim(),
    currentRole: String(body.currentRole || "").trim(),
    company: String(body.company || "").trim(),
    experienceYears: toNumber(body.experienceYears, 0),
    location: String(body.location || "").trim(),
    about: String(body.about || "").trim(),
    topics: toList(body.topics),
    skills: toList(body.skills),
    languages: toList(body.languages),
    education: String(body.education || "").trim(),
    achievements: String(body.achievements || "").trim(),
    availabilityNote: String(body.availabilityNote || "").trim(),
    responseTime: body.responseTime || "Within 24 hours",
    profileImageUrl,
    coverImageUrl,
    services,
    socialLinks: {
      linkedin: String(socialLinks?.linkedin || body.linkedin || "").trim(),
      portfolio: String(socialLinks?.portfolio || body.portfolio || "").trim(),
      introVideo: String(socialLinks?.introVideo || body.introVideo || "").trim(),
    },
    status: body.status === "paused" ? "paused" : "active",
  };

  if (!existingMentor) {
    payload.profileSlug = profileSlug;
  }

  return payload;
};

export const getMentors = async (req, res) => {
  try {
    const { topic, search } = req.query;
    const filter = { status: "active" };

    if (topic) {
      filter.topics = { $regex: String(topic), $options: "i" };
    }

    if (search) {
      const query = String(search).trim();
      filter.$or = [
        { firstName: { $regex: query, $options: "i" } },
        { lastName: { $regex: query, $options: "i" } },
        { headline: { $regex: query, $options: "i" } },
        { company: { $regex: query, $options: "i" } },
        { currentRole: { $regex: query, $options: "i" } },
        { topics: { $regex: query, $options: "i" } },
        { skills: { $regex: query, $options: "i" } },
      ];
    }

    const mentorDocs = await populateMentor(Mentor.find(filter).sort({ updatedAt: -1 }));
    const mentors = await Promise.all(
      mentorDocs.map(async (mentor) => (await attachMentorStats(mentor)).mentor)
    );

    res.status(200).json({
      success: true,
      mentors,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyMentorProfile = async (req, res) => {
  try {
    const user = await requireAlumniUser(req.user.id);
    const mentor = await populateMentor(Mentor.findOne({ user: req.user.id }));
    const dashboard = await attachMentorStats(mentor, { includeReviews: true });

    res.status(200).json({
      success: true,
      mentorExists: Boolean(mentor),
      mentor: dashboard.mentor,
      reviews: dashboard.reviews,
      user,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const createOrUpdateMyMentorProfile = async (req, res) => {
  try {
    const user = await requireAlumniUser(req.user.id);
    const existingMentor = await Mentor.findOne({ user: req.user.id });
    const payload = buildMentorPayload(req, existingMentor, user);

    if (payload.profileSlug) {
      const slugOwner = await Mentor.findOne({ profileSlug: payload.profileSlug });

      if (slugOwner && slugOwner.user.toString() !== req.user.id) {
        throw createError("This mentor profile link is already taken.", 409);
      }
    }

    const mentorDoc = await populateMentor(
      Mentor.findOneAndUpdate(
        { user: req.user.id },
        {
          $set: {
            ...payload,
            user: req.user.id,
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      )
    );
    const dashboard = await attachMentorStats(mentorDoc, { includeReviews: true });

    res.status(existingMentor ? 200 : 201).json({
      success: true,
      message: existingMentor ? "Mentor profile updated successfully." : "Mentor profile created successfully.",
      mentor: dashboard.mentor,
      reviews: dashboard.reviews,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateMyMentorStatus = async (req, res) => {
  try {
    await requireAlumniUser(req.user.id);

    const status = req.body.status === "paused" ? "paused" : "active";
    const mentorDoc = await populateMentor(
      Mentor.findOneAndUpdate(
        { user: req.user.id },
        { $set: { status } },
        { new: true, runValidators: true }
      )
    );

    if (!mentorDoc) {
      throw createError("Mentor profile not found.", 404);
    }

    const dashboard = await attachMentorStats(mentorDoc, { includeReviews: true });

    res.status(200).json({
      success: true,
      message: `Mentor profile ${status === "active" ? "activated" : "paused"}.`,
      mentor: dashboard.mentor,
      reviews: dashboard.reviews,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMentorBySlug = async (req, res) => {
  try {
    const mentor = await populateMentor(Mentor.findOne({ profileSlug: req.params.profileSlug }));

    if (!mentor) {
      return res.status(404).json({
        success: false,
        message: "Mentor profile not found.",
      });
    }

    const dashboard = await attachMentorStats(mentor, { includeReviews: true });

    res.status(200).json({
      success: true,
      mentor: dashboard.mentor,
      reviews: dashboard.reviews,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyConductedSessions = async (req, res) => {
  try {
    await requireAlumniUser(req.user.id);

    const mentor = await Mentor.findOne({ user: req.user.id });

    if (!mentor) {
      throw createError("Mentor profile not found.", 404);
    }

    await completePastScheduledSessions({ mentor: mentor._id });

    const sessions = await MentorSession.find({
      mentor: mentor._id,
      status: "completed",
    })
      .sort({ scheduledAt: -1 })
      .populate("mentee", "name email profilePicture")
      .lean();
    const reviews = await MentorReview.find({
      session: { $in: sessions.map((session) => session._id) },
    }).lean();
    const reviewBySession = new Map(
      reviews.map((review) => [review.session?.toString(), review])
    );

    res.status(200).json({
      success: true,
      sessions: sessions.map((session) => ({
        ...session,
        review: reviewBySession.get(session._id.toString()) || null,
      })),
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyMentorshipSessions = async (req, res) => {
  try {
    await requireStudentUser(req.user.id);

    await completePastScheduledSessions({ mentee: req.user.id });

    const sessions = await MentorSession.find({ mentee: req.user.id })
      .sort({ scheduledAt: -1, createdAt: -1 })
      .populate({
        path: "mentor",
        populate: {
          path: "user",
          select: "name email role profilePicture",
        },
      })
      .lean();
    const reviews = await MentorReview.find({
      session: { $in: sessions.map((session) => session._id) },
      reviewer: req.user.id,
    }).lean();
    const reviewBySession = new Map(
      reviews.map((review) => [review.session?.toString(), review])
    );

    res.status(200).json({
      success: true,
      sessions: sessions.map((session) => ({
        ...session,
        review: reviewBySession.get(session._id.toString()) || null,
      })),
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const createMentorSessionReview = async (req, res) => {
  try {
    const student = await requireStudentUser(req.user.id);
    const { sessionId } = req.params;

    if (!isObjectId(sessionId)) {
      throw createError("Mentorship session not found.", 404);
    }

    await completePastScheduledSessions({ _id: sessionId, mentee: req.user.id });

    const session = await MentorSession.findOne({
      _id: sessionId,
      mentee: req.user.id,
    }).populate("mentor");

    if (!session) {
      throw createError("Mentorship session not found.", 404);
    }

    if (session.status !== "completed") {
      throw createError("Only completed mentorship sessions can be reviewed.");
    }

    if (session.attendanceStatus === "missed") {
      throw createError("Missed sessions cannot be reviewed.");
    }

    const existingReview = await MentorReview.findOne({ session: session._id });

    if (existingReview) {
      throw createError("A review has already been submitted for this session.", 409);
    }

    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || "").trim();

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw createError("Rating must be between 1 and 5.");
    }

    if (!comment) {
      throw createError("Review comment is required.");
    }

    const review = await MentorReview.create({
      mentor: session.mentor._id || session.mentor,
      session: session._id,
      reviewer: req.user.id,
      reviewerName: student.name || "Mentee",
      reviewerAvatarUrl: student.profilePicture || "",
      rating,
      comment,
      reviewedAt: new Date(),
    });

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      review,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const createMentorServiceOrder = async (req, res) => {
  try {
    const student = await requireStudentUser(req.user.id);
    const mentor = await Mentor.findOne({
      profileSlug: req.params.profileSlug,
      status: "active",
    });

    if (!mentor) {
      throw createError("Mentor profile not found.", 404);
    }

    const service = findActiveService(mentor, req.body.serviceTitle);
    const amount = toNumber(service.price, 0);
    const scheduledAt = req.body.scheduledAt ? new Date(req.body.scheduledAt) : new Date();

    if (Number.isNaN(scheduledAt.getTime())) {
      throw createError("Select a valid session date and time.");
    }

    const baseSession = {
      mentor: mentor._id,
      mentee: req.user.id,
      menteeName: student.name || "Student",
      menteeEmail: student.email || "",
      serviceTitle: service.title,
      serviceType: service.type,
      scheduledAt,
      durationMinutes: service.durationMinutes || 30,
      amount,
      currency: "INR",
      status: "scheduled",
      attendanceStatus: "not-marked",
      meetingMode: req.body.meetingMode || "Video call",
      notes: req.body.notes || "",
    };

    if (amount <= 0) {
      const session = await MentorSession.create({
        ...baseSession,
        paymentStatus: "paid",
        paidAt: new Date(),
      });

      return res.status(201).json({
        success: true,
        message: "Free mentorship service booked.",
        keyId: "",
        order: null,
        session,
      });
    }

    const receipt = `men_${Date.now()}_${mentor._id.toString().slice(-6)}`;
    const { keyId, order } = await createRazorpayOrder({
      amount,
      currency: "INR",
      receipt,
      notes: {
        mentorId: mentor._id.toString(),
        studentId: req.user.id,
        serviceTitle: service.title,
      },
    });
    const session = await MentorSession.create({
      ...baseSession,
      paymentStatus: "initiated",
      razorpayOrderId: order.id,
    });

    res.status(201).json({
      success: true,
      message: "Mentorship payment order created.",
      keyId,
      order,
      session,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const verifyMentorServicePayment = async (req, res) => {
  try {
    const student = await requireStudentUser(req.user.id);
    const {
      sessionId,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = req.body;

    if (!sessionId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw createError("Razorpay payment details are required.");
    }

    const mentor = await Mentor.findOne({ profileSlug: req.params.profileSlug });

    if (!mentor) {
      throw createError("Mentor profile not found.", 404);
    }

    const session = await MentorSession.findOne({
      _id: sessionId,
      mentor: mentor._id,
      mentee: req.user.id,
    });

    if (!session) {
      throw createError("Mentorship booking not found.", 404);
    }

    if (session.razorpayOrderId !== razorpayOrderId) {
      throw createError("Payment order does not match this mentorship booking.");
    }

    const { keySecret } = getRazorpayConfig();
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      session.paymentStatus = "failed";
      await session.save();
      throw createError("Payment verification failed.");
    }

    session.paymentStatus = "paid";
    session.razorpayPaymentId = razorpayPaymentId;
    session.razorpaySignature = razorpaySignature;
    session.paidAt = session.paidAt || new Date();
    await session.save();

    res.status(200).json({
      success: true,
      message: `Mentorship session booked for ${student.name}.`,
      session,
    });
  } catch (error) {
    sendError(res, error);
  }
};
