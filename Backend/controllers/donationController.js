import crypto from "crypto";
import mongoose from "mongoose";
import Donation from "../models/donation.js";
import User from "../models/user.js";

const userSelect = "name email role profilePicture";
const donorRoles = new Set(["student", "alumni"]);

const sendError = (res, error) => {
  const statusCode = error.name === "ValidationError" ? 400 : error.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: error.message || "Internal Server Error",
  });
};

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateDonation = (query) =>
  query
    .populate("createdBy", userSelect)
    .populate("contributions.user", userSelect);

const getCurrentUser = async (req) =>
  User.findById(req.user?.id).select(userSelect);

const parseAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : undefined;
};

const parseList = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const isSameId = (left, right) =>
  left && right && left.toString() === right.toString();

const assignIfPresent = (target, source, key) => {
  if (source[key] !== undefined) {
    target[key] = source[key];
  }
};

const getRazorpayConfig = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY;
  const keySecret =
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.RAZORPAY_SECRET ||
    process.env.RAZORPAY_KEY_SECRET_KEY;

  if (!keyId || !keySecret) {
    throw createError(500, "Razorpay keys are not configured.");
  }

  return { keyId, keySecret };
};

const buildDonationPayload = (req) => {
  const payload = {};
  const textFields = [
    "title",
    "category",
    "description",
    "organizer",
    "beneficiaries",
    "status",
  ];

  textFields.forEach((key) => assignIfPresent(payload, req.body, key));

  if (req.body.goalAmount !== undefined) {
    payload.goalAmount = parseAmount(req.body.goalAmount);
  }

  if (req.body.raisedAmount !== undefined) {
    payload.raisedAmount = parseAmount(req.body.raisedAmount);
  }

  if (req.body.donorCount !== undefined) {
    payload.donorCount = parseAmount(req.body.donorCount);
  }

  if (req.body.deadline !== undefined) {
    payload.deadline = req.body.deadline ? new Date(req.body.deadline) : null;
  }

  if (req.body.impactAreas !== undefined) {
    payload.impactAreas = parseList(req.body.impactAreas);
  }

  if (req.file?.path) {
    payload.imageUrl = req.file.path;
  }

  return payload;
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
    throw createError(
      502,
      data.error?.description || "Unable to create Razorpay order.",
    );
  }

  return { keyId, order: data };
};

export const authorizeDonationAdmin = async (req, res, next) => {
  try {
    const currentUser = await getCurrentUser(req);

    if (currentUser?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can manage donation details.",
      });
    }

    req.currentUser = currentUser;
    return next();
  } catch (error) {
    return sendError(res, error);
  }
};

export const getDonations = async (req, res) => {
  try {
    const donations = await populateDonation(Donation.find().sort({ createdAt: -1 }));
    res.json({ success: true, donations });
  } catch (error) {
    sendError(res, error);
  }
};

export const getDonationById = async (req, res) => {
  try {
    const { donationId } = req.params;

    if (!isObjectId(donationId)) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    const donation = await populateDonation(Donation.findById(donationId));

    if (!donation) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    res.json({ success: true, donation });
  } catch (error) {
    sendError(res, error);
  }
};

export const getMyDonations = async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req);

    if (!donorRoles.has(currentUser?.role)) {
      return res.status(403).json({
        success: false,
        message: "Only students and alumni can view their donations.",
      });
    }

    const donations = await Donation.find({
      "contributions.user": req.user.id,
    })
      .select("title category status imageUrl contributions")
      .sort({ updatedAt: -1 })
      .lean();
    const userDonations = donations
      .flatMap((donation) =>
        donation.contributions
          .filter(
            (contribution) =>
              isSameId(contribution.user, req.user.id) &&
              contribution.status === "paid",
          )
          .map((contribution) => ({
            _id: contribution._id,
            donation: {
              _id: donation._id,
              title: donation.title,
              category: donation.category,
              status: donation.status,
              imageUrl: donation.imageUrl,
            },
            amount: contribution.amount,
            message: contribution.message,
            anonymous: contribution.anonymous,
            status: contribution.status,
            razorpayPaymentId: contribution.razorpayPaymentId,
            donatedAt: contribution.donatedAt,
            createdAt: contribution.createdAt,
          })),
      )
      .sort(
        (first, second) =>
          new Date(second.donatedAt || second.createdAt || 0) -
          new Date(first.donatedAt || first.createdAt || 0),
      );

    res.json({
      success: true,
      donations: userDonations,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const createDonationDetail = async (req, res) => {
  try {
    const donation = await Donation.create({
      ...buildDonationPayload(req),
      createdBy: req.currentUser._id,
    });
    const savedDonation = await populateDonation(Donation.findById(donation._id));

    res.status(201).json({ success: true, donation: savedDonation });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateDonationDetail = async (req, res) => {
  try {
    const { donationId } = req.params;

    if (!isObjectId(donationId)) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    const donation = await Donation.findById(donationId);

    if (!donation) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    Object.assign(donation, buildDonationPayload(req));
    await donation.save();

    const updatedDonation = await populateDonation(Donation.findById(donation._id));

    res.json({
      success: true,
      message: "Donation detail updated successfully.",
      donation: updatedDonation,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteDonationDetail = async (req, res) => {
  try {
    const { donationId } = req.params;

    if (!isObjectId(donationId)) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    const donation = await Donation.findByIdAndDelete(donationId);

    if (!donation) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    res.json({
      success: true,
      message: "Donation detail deleted successfully.",
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const createDonationOrder = async (req, res) => {
  try {
    const { donationId } = req.params;

    if (!isObjectId(donationId)) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    const [donation, currentUser] = await Promise.all([
      Donation.findById(donationId),
      getCurrentUser(req),
    ]);

    if (!donation) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    if (!donorRoles.has(currentUser?.role)) {
      throw createError(403, "Only students and alumni can donate.");
    }

    if (donation.status !== "active") {
      throw createError(400, "This donation is not accepting payments right now.");
    }

    const amount = parseAmount(req.body.amount);

    if (!amount || amount < 1) {
      throw createError(400, "Donation amount must be at least 1.");
    }

    const anonymous = req.body.anonymous === true || req.body.anonymous === "true";
    const donorName = anonymous
      ? "Anonymous donor"
      : (req.body.donorName || currentUser?.name || "AlmaConnect donor").trim();
    const donorEmail = (req.body.donorEmail || currentUser?.email || "").trim();
    const receipt = `don_${Date.now()}_${donation._id.toString().slice(-6)}`;
    const { keyId, order } = await createRazorpayOrder({
      amount,
      currency: donation.currency || "INR",
      receipt,
      notes: {
        donationId: donation._id.toString(),
        userId: req.user.id,
        donorName,
        title: donation.title,
      },
    });

    donation.contributions.push({
      user: req.user.id,
      donorName,
      donorEmail,
      amount,
      message: req.body.message || "",
      anonymous,
      razorpayOrderId: order.id,
      status: "initiated",
    });
    await donation.save();

    const contribution = donation.contributions[donation.contributions.length - 1];

    res.status(201).json({
      success: true,
      message: "Payment order created.",
      keyId,
      order,
      contribution,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const verifyDonationPayment = async (req, res) => {
  try {
    const { donationId } = req.params;
    const {
      contributionId,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = req.body;

    if (!isObjectId(donationId) || !isObjectId(contributionId)) {
      return res.status(404).json({ success: false, message: "Donation payment not found." });
    }

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw createError(400, "Razorpay payment details are required.");
    }

    const { keySecret } = getRazorpayConfig();
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      throw createError(400, "Payment verification failed.");
    }

    const donation = await Donation.findOne({
      _id: donationId,
      "contributions._id": contributionId,
    });

    if (!donation) {
      return res.status(404).json({ success: false, message: "Donation payment not found." });
    }

    const contribution = donation.contributions.id(contributionId);

    if (contribution.razorpayOrderId !== razorpayOrderId) {
      throw createError(400, "Payment order does not match this donation.");
    }

    const wasAlreadyPaid = contribution.status === "paid";
    contribution.status = "paid";
    contribution.razorpayPaymentId = razorpayPaymentId;
    contribution.razorpaySignature = razorpaySignature;
    contribution.donatedAt = contribution.donatedAt || new Date();

    if (!wasAlreadyPaid) {
      donation.raisedAmount += contribution.amount;
      donation.donorCount += 1;

      if (donation.raisedAmount >= donation.goalAmount && donation.status === "active") {
        donation.status = "completed";
      }
    }

    await donation.save();

    const updatedDonation = await populateDonation(Donation.findById(donation._id));

    res.json({
      success: true,
      message: "Donation completed successfully.",
      donation: updatedDonation,
      contribution,
    });
  } catch (error) {
    sendError(res, error);
  }
};

export const getDonationContributions = async (req, res) => {
  try {
    const { donationId } = req.params;

    if (!isObjectId(donationId)) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    const donation = await populateDonation(Donation.findById(donationId));

    if (!donation) {
      return res.status(404).json({ success: false, message: "Donation detail not found." });
    }

    const contributions = [...donation.contributions].sort(
      (first, second) =>
        new Date(second.donatedAt || second.createdAt || 0) -
        new Date(first.donatedAt || first.createdAt || 0),
    );

    res.json({
      success: true,
      contributions,
    });
  } catch (error) {
    sendError(res, error);
  }
};
