import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { connectDB } from "./db.js";
import authRoutes from "./routes/auth.js";
import workoutRoutes from "./routes/workout.js";
import sessionRoutes from "./routes/session.js";
import userRoutes from "./routes/user.js";
import exerciseRoutes from "./routes/exercise.js"

dotenv.config();
connectDB();

const app = express();

app.use(cors({
  origin: [
    'http://localhost:8081',
    'http://192.168.1.10:8081',
    'exp://192.168.1.10:8081',
    'http://10.0.2.2:8081'
  ],  credentials: true,
}));
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/exercises", exerciseRoutes);
app.use("/api/workouts", workoutRoutes);
app.use('/api/sessions', sessionRoutes);
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server running : port - ${PORT}`));
