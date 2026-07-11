import express from "express";
import {
  authorizeDonationAdmin,
  createDonationDetail,
  createDonationOrder,
  deleteDonationDetail,
  getDonationById,
  getDonationContributions,
  getDonations,
  getMyDonations,
  updateDonationDetail,
  verifyDonationPayment,
} from "../controllers/donationController.js";
import authenticateJWT from "../middlewares/auth.js";
import { imageUpload } from "../middlewares/upload.js";

const router = express.Router();

router.get("/", getDonations);
router.get("/my/contributions", authenticateJWT, getMyDonations);
router.get("/:donationId", getDonationById);
router.get(
  "/:donationId/contributions",
  authenticateJWT,
  authorizeDonationAdmin,
  getDonationContributions,
);
router.post(
  "/",
  authenticateJWT,
  authorizeDonationAdmin,
  imageUpload.single("image"),
  createDonationDetail,
);
router.patch(
  "/:donationId",
  authenticateJWT,
  authorizeDonationAdmin,
  imageUpload.single("image"),
  updateDonationDetail,
);
router.delete("/:donationId", authenticateJWT, authorizeDonationAdmin, deleteDonationDetail);
router.post("/:donationId/orders", authenticateJWT, createDonationOrder);
router.post("/:donationId/verify", authenticateJWT, verifyDonationPayment);

export default router;
