import { body } from 'express-validator';
import mongoose from 'mongoose';

export const createSessionValidator = [
  body('workoutTemplateId')
    .optional()
    .isMongoId()
    .withMessage('Invalid workout template ID'),
  
  body('exercises')
    .isArray({ min: 1 })
    .withMessage('At least one exercise is required'),
  
  (req, res, next) => {
    const { exercises } = req.body;
    
    if (!exercises || !Array.isArray(exercises)) {
      return next();
    }

    const errors = [];
    
    const isSimpleFormat = exercises.length > 0 && typeof exercises[0] === 'string';
    const isComplexFormat = exercises.length > 0 && typeof exercises[0] === 'object';

    if (isSimpleFormat) {
      exercises.forEach((exerciseId, index) => {
        if (!mongoose.Types.ObjectId.isValid(exerciseId)) {
          errors.push({
            location: 'body',
            msg: 'Invalid exercise ID',
            path: `exercises[${index}]`,
            type: 'field'
          });
        }
      });
    } else if (isComplexFormat) {
      exercises.forEach((exercise, index) => {
        if (!exercise.exercise || !mongoose.Types.ObjectId.isValid(exercise.exercise)) {
          errors.push({
            location: 'body',
            msg: 'Exercise ID is required',
            path: `exercises[${index}].exercise`,
            type: 'field'
          });
        }
        
        if (!exercise.sets || !Array.isArray(exercise.sets)) {
          errors.push({
            location: 'body',
            msg: 'Sets array is required',
            path: `exercises[${index}].sets`,
            type: 'field'
          });
        } else {
          exercise.sets.forEach((set, setIndex) => {
            if (set.reps === undefined || set.reps === null) {
              errors.push({
                location: 'body',
                msg: 'Reps must be a non-negative integer',
                path: `exercises[${index}].sets[${setIndex}].reps`,
                type: 'field'
              });
            }
            if (set.weight === undefined || set.weight === null) {
              errors.push({
                location: 'body',
                msg: 'Weight must be a non-negative number',
                path: `exercises[${index}].sets[${setIndex}].weight`,
                type: 'field'
              });
            }
          });
        }
      });
    } else {
      errors.push({
        location: 'body',
        msg: 'Invalid exercises format',
        path: 'exercises',
        type: 'field'
      });
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }
    
    next();
  }
];

export const updateSessionValidator = createSessionValidator;
