import { Router } from 'express';
import { departmentController } from '../controllers/departmentController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationSchema, Role } from '@worker-scheduler/shared';
import {
  createDepartmentSchema,
  updateDepartmentSchema,
} from '@worker-scheduler/shared';

export const departmentRouter = Router();

departmentRouter.get(
  '/',
  authenticate,
  validate({ query: paginationSchema }),
  departmentController.list,
);

departmentRouter.get(
  '/:id',
  authenticate,
  departmentController.getById,
);

departmentRouter.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: createDepartmentSchema }),
  departmentController.create,
);

departmentRouter.patch(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: updateDepartmentSchema }),
  departmentController.update,
);

departmentRouter.delete(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  departmentController.remove,
);
