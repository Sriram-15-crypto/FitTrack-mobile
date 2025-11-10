import Workout from "../model/workout.js";

export const getWorkouts = async (req, res) => {
  try {
    console.log("🔹 [BACKEND] Get workouts called by user:", req.user?._id);
    console.log("🔹 [BACKEND] User email:", req.user?.email);
    
    const workouts = await Workout.find().populate("exercises");
    
    console.log("🔹 [BACKEND] Raw workouts from DB:", workouts);
    console.log("🔹 [BACKEND] Number of workouts found:", workouts.length);
    
    res.status(200).json(workouts);
  } catch (err) {
    console.error("❌ [BACKEND] Get workouts error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const createWorkout = async (req, res) => {
  try {
    console.log("🔹 [BACKEND] Create workout called with:", req.body);
    const { name, description, exercises } = req.body;
    const workout = await Workout.create({ name, description, exercises });
    
    console.log("🔹 [BACKEND] Workout created:", workout);
    res.status(201).json(workout);
  } catch (err) {
    console.error("❌ [BACKEND] Create workout error:", err);
    res.status(500).json({ message: err.message });
  }
};
