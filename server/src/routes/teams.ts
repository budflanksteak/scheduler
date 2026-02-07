import { Router } from 'express';
import { teamController } from '../controllers/teamController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paginationSchema, Role } from '@worker-scheduler/shared';
import {
  createTeamSchema,
  updateTeamSchema,
} from '@worker-scheduler/shared';

export const teamRouter = Router();

teamRouter.get(
  '/',
  authenticate,
  validate({ query: paginationSchema }),
  teamController.list,
);

teamRouter.get(
  '/:id',
  authenticate,
  teamController.getById,
);

teamRouter.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: createTeamSchema }),
  teamController.create,
);

teamRouter.patch(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: updateTeamSchema }),
  teamController.update,
);

teamRouter.delete(
  '/:id',
  authenticate,
  requireRole(Role.ADMIN),
  teamController.remove,
);
