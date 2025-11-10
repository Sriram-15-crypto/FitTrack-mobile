import { body, validationResult } from "express-validator";

export const workoutValidator = [
  body("name").notEmpty().withMessage("Workout name is required"),
  body("description").optional().isString(),
  body("exercises").isArray({ min: 1 }).withMessage("At least one exercise is required"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  },
];
