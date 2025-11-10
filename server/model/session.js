import mongoose from "mongoose";

const setSchema = new mongoose.Schema({
  setNumber: { type: Number, required: true },
  targetReps: { type: Number, default: 10 },
  actualReps: { type: Number, default: 0 },
  weight: { type: Number, default: 0 },
  notes: { type: String, default: "" },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date }
});

const exerciseSessionSchema = new mongoose.Schema({
  exercise: { 
    type: mongoose.Schema.Types.ObjectId, 
    required: true 
  },
  sets: [setSchema],
  notes: { type: String, default: "" }
});

const sessionSchema = new mongoose.Schema(
  {
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      required: true 
    },
    workoutTemplate: { 
      type: mongoose.Schema.Types.ObjectId 
    },
    exercises: [exerciseSessionSchema],
    status: { 
      type: String, 
      enum: ["active", "completed", "paused"], 
      default: "active" 
    },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
    duration: { type: Number, default: 0 },
    totalVolume: { type: Number, default: 0 },
    notes: { type: String, default: "" }
  },
  { timestamps: true }
);

export default mongoose.model("Session", sessionSchema);