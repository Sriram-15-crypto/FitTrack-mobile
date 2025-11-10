import express from "express";
import { getHistory } from "../controller/history.js";
import { historyValidator } from "../middleware/validateHistory.js";
import { protect } from "../middleware/middleware.js";

const router = express.Router();

router.get("/history", protect, historyValidator, getHistory);

export default router;
