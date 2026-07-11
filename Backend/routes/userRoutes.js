import express from "express";
import userController from "../controllers/userController.js";
import auth from "../middlewares/auth.js";

const {
  getUsers,
} = userController;

const router = express.Router();
router.get("/", getUsers);
export default router;