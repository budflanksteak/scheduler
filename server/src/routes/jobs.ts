import { Router } from 'express';
import { jobController } from '../controllers/jobController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationSchema, Role } from '@worker-scheduler/shared';
import { createJobSchema, updateJobSchema } from '@worker-scheduler/shared';

export const jobRouter = Router();

// List jobs (authenticated)
jobRouter.get(
  '/',
  authenticate,
  validate(paginationSchema, 'query'),
  jobController.list,
);

// Get job by ID (authenticated)
jobRouter.get(
  '/:id',
  authenticate,
  jobController.getById,
);

// Create job (admin only)
jobRouter.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate(createJobSchema),
  jobController.create,
);

// Update job (admin only)
jobRouter.patch(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  validate(updateJobSchema),
  jobController.update,
);

// Delete job (admin only)
jobRouter.delete(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  jobController.remove,
);
