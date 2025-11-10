import mongoose from "mongoose";

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  muscleGroup: { type: String, required: true },
  defaultSets: { type: Number, default: 3 },
  defaultReps: { type: Number, default: 10 },
  equipment: { type: String },
});

export default mongoose.model("Exercise", exerciseSchema);
