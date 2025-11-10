import express from "express";
import { getWorkouts, createWorkout } from "../controller/workout.js";
import { protect } from "../middleware/middleware.js";
import { workoutValidator } from "../middleware/validateWorkout.js";

const router = express.Router();

router.get("/", protect, getWorkouts);
router.post("/", protect, workoutValidator, createWorkout);

export default router;