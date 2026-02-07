import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { Role } from '@worker-scheduler/shared';
import * as autoScheduleController from '../controllers/autoScheduleController.js';

export const autoScheduleRouter = Router();

autoScheduleRouter.use(authenticate);
autoScheduleRouter.use(requireRole(Role.ADMIN));

autoScheduleRouter.post('/run', autoScheduleController.run);
autoScheduleRouter.post('/:id/apply', autoScheduleController.apply);
autoScheduleRouter.post('/:id/cancel', autoScheduleController.cancel);
autoScheduleRouter.get('/history', autoScheduleController.history);
