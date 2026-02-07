import { Router } from 'express';
import { employeeController } from '../controllers/employeeController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationSchema, Role } from '@worker-scheduler/shared';
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  createUnavailabilitySchema,
} from '@worker-scheduler/shared';

export const employeeRouter = Router();

// List employees (authenticated)
employeeRouter.get(
  '/',
  authenticate,
  validate({ query: paginationSchema }),
  employeeController.list,
);

// Get employee by ID (authenticated)
employeeRouter.get(
  '/:id',
  authenticate,
  employeeController.getById,
);

// Create employee (admin only)
employeeRouter.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: createEmployeeSchema }),
  employeeController.create,
);

// Update employee (admin only)
employeeRouter.patch(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: updateEmployeeSchema }),
  employeeController.update,
);

// Delete employee (admin only)
employeeRouter.delete(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  employeeController.remove,
);

// Add unavailability (admin only)
employeeRouter.post(
  '/:id/unavailability',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: createUnavailabilitySchema }),
  employeeController.addUnavailability,
);

// Remove unavailability (admin only)
employeeRouter.delete(
  '/:id/unavailability/:unavailabilityId',
  authenticate,
  requireRole(Role.ADMIN),
  employeeController.removeUnavailability,
);

// Get assignment history (authenticated)
employeeRouter.get(
  '/:id/assignments',
  authenticate,
  employeeController.getAssignmentHistory,
);

// Get assignment counts by job (authenticated)
employeeRouter.get(
  '/:id/counts',
  authenticate,
  employeeController.getAssignmentCounts,
);
