// controllers/historyController.js - SIMPLIFIED VERSION
import Session from "../model/session.js";

// GET /api/sessions/history?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
export const getHistory = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = { user: req.user._id };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const sessions = await Session.find(query).sort({ date: -1 });

    // Metrics: total volume
    let totalVolume = {};
    let personalBest = {};

    sessions.forEach((session) => {
      session.exercises.forEach((ex) => {
        const exerciseId = ex.exercise.toString();
        ex.sets.forEach((set) => {
          // total volume / exercise
          totalVolume[exerciseId] =
            (totalVolume[exerciseId] || 0) + set.reps * set.weight;

          // personal best / exercise
          personalBest[exerciseId] =
            Math.max(personalBest[exerciseId] || 0, set.weight);
        });
      });
    });

    res.status(200).json({
      sessions,
      metrics: {
        totalVolume,
        personalBest,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};