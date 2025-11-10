import express from "express";
import { getExercises, createExercise } from "../controller/exercise.js";
import { protect } from "../middleware/middleware.js";
import { exerciseValidator } from "../middleware/validateExercise.js";

const router = express.Router();

router.get("/", protect, getExercises);
router.post("/", protect,exerciseValidator, createExercise);

export default router;
