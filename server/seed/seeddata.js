import mongoose from "mongoose";
import dotenv from "dotenv";
import { connectDB } from "../db.js";
import Workout from "../model/workout.js";

dotenv.config();

const seedWorkouts = [
  {
    name: "Full Body Beginner",
    description: "Basic workout for overall fitness",
    exercises: [
      { name: "Push Ups", muscleGroup: "Chest", defaultSets: 3, defaultReps: 10, equipment: "None" },
      { name: "Squats", muscleGroup: "Legs", defaultSets: 3, defaultReps: 15, equipment: "None" },
      { name: "Plank", muscleGroup: "Core", defaultSets: 3, defaultReps: 1, equipment: "None" },
    ],
  },
  {
    name: "Upper Body Strength",
    description: "Intermediate upper body workout",
    exercises: [
      { name: "Bench Press", muscleGroup: "Chest", defaultSets: 4, defaultReps: 8, equipment: "Barbell" },
      { name: "Pull Ups", muscleGroup: "Back", defaultSets: 3, defaultReps: 10, equipment: "Pull-up bar" },
    ],
  },
];

const seed = async () => {
  await connectDB();
  await Workout.deleteMany();
  await Workout.insertMany(seedWorkouts);
  console.log("Seed data inserted");
  mongoose.connection.close();
};

seed();
