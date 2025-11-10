import { body, validationResult } from "express-validator";

export const updateUserValidator = [
  body("name").optional().isString().withMessage("Name must be a string"),
  body("weight").optional().isFloat({ min: 0 }).withMessage("Weight must be a positive number"),
  body("height").optional().isFloat({ min: 0 }).withMessage("Height must be a positive number"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  },
];
