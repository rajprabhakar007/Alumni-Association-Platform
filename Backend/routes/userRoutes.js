import express from 'express'
import userController from '../controllers/userController.js';
import auth from '../middlewares/auth.js'
const { createUser } = userController;
const { loginUser } = userController;
const { refreshToken } = userController;
const { fetchUserDetails } = userController;
const router = express.Router();

router.get("/fetchUserDetails",auth,fetchUserDetails);
router.post("/register",createUser);
router.post("/refresh",refreshToken);
router.post("/login",loginUser);
export default router;