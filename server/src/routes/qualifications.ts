import { Router } from 'express';
import { qualificationController } from '../controllers/qualificationController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationSchema, Role } from '@worker-scheduler/shared';
import {
  createQualificationSchema,
  updateQualificationSchema,
} from '@worker-scheduler/shared';

export const qualificationRouter = Router();

qualificationRouter.get(
  '/',
  authenticate,
  validate({ query: paginationSchema }),
  qualificationController.list,
);

qualificationRouter.get(
  '/:id',
  authenticate,
  qualificationController.getById,
);

qualificationRouter.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: createQualificationSchema }),
  qualificationController.create,
);

qualificationRouter.patch(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: updateQualificationSchema }),
  qualificationController.update,
);

qualificationRouter.delete(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  qualificationController.remove,
);
