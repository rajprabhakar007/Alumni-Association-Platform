import express from 'express';
import auth from '../middlewares/auth.js'
const router = express.Router();
import dummy from '../controllers/dummyController.js'
router.post("/",auth,dummy)
export default router;