import { Router } from 'express';
import { assignmentController } from '../controllers/assignmentController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Role } from '@worker-scheduler/shared';
import {
  createAssignmentSchema,
  batchCreateAssignmentsSchema,
  updateAssignmentSchema,
} from '@worker-scheduler/shared';

export const assignmentRouter = Router();

// List assignments (authenticated)
assignmentRouter.get(
  '/',
  authenticate,
  assignmentController.list,
);

// Get assignment by ID (authenticated)
assignmentRouter.get(
  '/:id',
  authenticate,
  assignmentController.getById,
);

// Create assignment (admin only)
assignmentRouter.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate(createAssignmentSchema),
  assignmentController.create,
);

// Batch create assignments (admin only)
assignmentRouter.post(
  '/batch',
  authenticate,
  requireRole(Role.ADMIN),
  validate(batchCreateAssignmentsSchema),
  assignmentController.batchCreate,
);

// Update assignment (admin only)
assignmentRouter.patch(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  validate(updateAssignmentSchema),
  assignmentController.update,
);

// Delete assignment (admin only)
assignmentRouter.delete(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  assignmentController.remove,
);

// Batch delete assignments (admin only)
assignmentRouter.delete(
  '/batch',
  authenticate,
  requireRole(Role.ADMIN),
  assignmentController.batchDelete,
);
