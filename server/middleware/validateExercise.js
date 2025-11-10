import { body, validationResult } from "express-validator";

export const exerciseValidator = [
  body("name").notEmpty().withMessage("Exercise name is required"),
  body("muscleGroup").notEmpty().withMessage("Muscle group is required"),
  body("defaultSets").isInt({ min: 1 }).withMessage("Default sets must be a positive integer"),
  body("defaultReps").isInt({ min: 1 }).withMessage("Default reps must be a positive integer"),
  body("equipment").optional().isString(),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  },
];
