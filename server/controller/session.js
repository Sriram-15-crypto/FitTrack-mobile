import Session from "../model/session.js";

export const startSession = async (req, res) => {
  try {
    console.log("🔹 [SERVER] startSession called");
    console.log("🔹 Body received:", req.body);
    
    const { workoutTemplateId, exercises } = req.body;

    if (!exercises || !Array.isArray(exercises) || exercises.length === 0) {
      return res.status(400).json({ message: "Exercises array is required with at least one exercise" });
    }

    let exercisesData = [];

    const isSimpleFormat = exercises.length > 0 && typeof exercises[0] === 'string';
    
    if (isSimpleFormat) {
      console.log("🔹 Processing simple exercise IDs format");
      
      try {
        const exerciseDetails = await Exercise.find({
          _id: { $in: exercises }
        });
        
        console.log("🔹 Found exercise details:", exerciseDetails.length);
        
        const exerciseMap = {};
        exerciseDetails.forEach(ex => {
          exerciseMap[ex._id.toString()] = ex;
        });

        exercisesData = exercises.map(exerciseId => {
          const exerciseDetail = exerciseMap[exerciseId];
          const defaultSets = exerciseDetail?.defaultSets || 3;
          const defaultReps = exerciseDetail?.defaultReps || 10;

          console.log(`🔹 Creating sets for ${exerciseId}: ${defaultSets}x${defaultReps}`);

          return {
            exercise: exerciseId,
            sets: Array(defaultSets).fill().map((_, index) => ({
              setNumber: index + 1,
              targetReps: defaultReps,
              reps: 0,
              weight: 0,
              notes: "",
              completed: false
            }))
          };
        });
      } catch (exerciseError) {
        console.error("❌ Error fetching exercise details:", exerciseError);
        exercisesData = exercises.map(exerciseId => ({
          exercise: exerciseId,
          sets: Array(3).fill().map((_, index) => ({
            setNumber: index + 1,
            targetReps: 10,
            reps: 0,
            weight: 0,
            notes: "",
            completed: false
          }))
        }));
      }
    } else {
      console.log("🔹 Processing complex exercises format");
      exercisesData = exercises.map(ex => ({
        exercise: ex.exercise,
        sets: ex.sets.map(set => ({
          setNumber: set.setNumber,
          targetReps: set.targetReps || 10,
          reps: set.reps || 0,
          weight: set.weight || 0,
          notes: set.notes || "",
          completed: set.completed || false
        }))
      }));
    }

    const sessionData = {
      user: req.user._id,
      workoutTemplate: workoutTemplateId,
      exercises: exercisesData
    };

    console.log("🔹 Final session data to save:", sessionData);
    
    const session = await Session.create(sessionData);
    
    console.log("🔹 Session created successfully:", session._id);
    res.status(201).json(session);
  } catch (err) {
    console.error("❌ Start session error:", err);
    
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(error => error.message);
      return res.status(400).json({ message: 'Validation failed', errors });
    }
    
    if (err.name === 'CastError') {
      return res.status(400).json({ message: `Invalid ID format: ${err.value}` });
    }
    
    res.status(500).json({ message: err.message });
  }
};

export const getSession = async (req, res) => {
  try {
    const session = await Session.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    res.status(200).json(session);
  } catch (err) {
    console.error("Get session error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const updateSession = async (req, res) => {
  try {
    const { exercises, status, notes, duration } = req.body;
    const sessionId = req.params.id;

    const session = await Session.findOne({ 
      _id: sessionId, 
      user: req.user._id 
    });

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (exercises) session.exercises = exercises;
    if (status) session.status = status;
    if (notes !== undefined) session.notes = notes;
    if (duration) session.duration = duration;

    if (status === 'completed' && !session.endedAt) {
      session.endedAt = new Date();
    }

    const updatedSession = await session.save();
    res.status(200).json(updatedSession);
  } catch (err) {
    console.error("Update session error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getUserSessions = async (req, res) => {
  try {
    const { startDate, endDate, status, limit = 20 } = req.query;
    
    let filter = { user: req.user._id };

    if (startDate || endDate) {
      filter.startedAt = {};
      if (startDate) filter.startedAt.$gte = new Date(startDate);
      if (endDate) filter.startedAt.$lte = new Date(endDate);
    }

    if (status) {
      filter.status = status;
    }

    const sessions = await Session.find(filter)
      .populate({
        path: 'workoutTemplate',
        select: 'name description'
      })
      .populate({
        path: 'exercises.exercise',
        select: 'name muscleGroup equipment'
      })
      .sort({ startedAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json(sessions);
  } catch (err) {
    console.error("Get sessions error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getTrainingVolume = async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.user._id }).populate(
      "exercises.exercise"
    );

    const volumeByDate = {};

    sessions.forEach((session) => {
      const dateKey = session.startedAt.toISOString().split("T")[0];
      if (!volumeByDate[dateKey]) volumeByDate[dateKey] = 0;

      session.exercises.forEach((ex) => {
        ex.sets.forEach((set) => {
          volumeByDate[dateKey] += (set.weight || 0) * (set.reps || 0);
        });
      });
    });

    // Convert to array for charting
    const result = Object.entries(volumeByDate).map(([date, totalVolume]) => ({
      date,
      totalVolume,
    }));

    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getPersonalBest = async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.user._id }).populate(
      "exercises.exercise"
    );

    const pbMap = {};

    sessions.forEach((session) => {
      session.exercises.forEach((ex) => {
        const exerciseName = ex.exercise.name;
        const maxWeight = Math.max(...ex.sets.map((s) => s.weight || 0));
        if (!pbMap[exerciseName] || maxWeight > pbMap[exerciseName]) {
          pbMap[exerciseName] = maxWeight;
        }
      });
    });

    const result = Object.entries(pbMap).map(([exerciseName, maxWeight]) => ({
      exerciseName,
      maxWeight,
    }));

    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};