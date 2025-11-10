import Exercise from "../model/exercise.js";

export const getExercises = async (req, res) => {
  try {
    const exercises = await Exercise.find();
    res.status(200).json(exercises);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const createExercise = async (req, res) => {
  try {
    const { name, muscleGroup, defaultSets, defaultReps, equipment } = req.body;
    const exercise = await Exercise.create({
      name,
      muscleGroup,
      defaultSets,
      defaultReps,
      equipment,
    });
    res.status(201).json(exercise);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
