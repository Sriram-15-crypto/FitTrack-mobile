import mongoose from "mongoose";

const workoutSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  exercises: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exercise",
    },
  ],
});

export default mongoose.model("Workout", workoutSchema);
