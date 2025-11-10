import express from "express";
import {
  startSession,
  updateSession,
  getUserSessions,
  getTrainingVolume,
  getPersonalBest,
  getSession,
} from "../controller/session.js";
import { protect } from "../middleware/middleware.js";
import { createSessionValidator, updateSessionValidator } from "../middleware/validatesession.js";

const router = express.Router();
router.get("/:id", protect, getSession);
router.post("/", protect,createSessionValidator, startSession);
router.put("/:id", protect, updateSessionValidator, updateSession);
router.get("/", protect, getUserSessions);
router.get("/metrics/volume", protect, getTrainingVolume);
router.get("/metrics/pb", protect, getPersonalBest);

export default router;
