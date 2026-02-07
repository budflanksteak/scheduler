import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { scheduleController } from '../controllers/scheduleController.js';

export const scheduleRouter = Router();

scheduleRouter.use(authenticate);

scheduleRouter.get('/day/:date', scheduleController.getDaySchedule);
scheduleRouter.get('/week/:date', scheduleController.getWeekSchedule);
scheduleRouter.get('/month/:year/:month', scheduleController.getMonthSchedule);
scheduleRouter.get('/range', scheduleController.getRangeSchedule);
scheduleRouter.get('/my', scheduleController.getMySchedule);
