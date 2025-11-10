import express from "express";
import { registerUser, loginUser, refreshTokenController } from "../controller/authController.js";
import { loginValidator, registerValidator } from "../middleware/validateAuth.js";

const router = express.Router();

router.post("/register", registerValidator, registerUser);
router.post("/login", loginValidator, loginUser);
router.post("/refresh-token", refreshTokenController);

export default router;
