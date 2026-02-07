import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { validateAssignmentSchema, Role } from '@worker-scheduler/shared';
import * as validationController from '../controllers/validationController.js';

export const validationRouter = Router();

validationRouter.post(
  '/assignment',
  authenticate,
  requireRole(Role.ADMIN),
  validate(validateAssignmentSchema),
  validationController.validateAssignment
);
