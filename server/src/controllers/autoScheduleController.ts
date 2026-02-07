import type { Request, Response, NextFunction } from 'express';
import * as autoScheduler from '../services/autoScheduler/index.js';
import { autoScheduleSchema } from '@worker-scheduler/shared';

export async function run(req: Request, res: Response, next: NextFunction) {
  try {
    const params = autoScheduleSchema.parse(req.body);
    const result = await autoScheduler.runAutoSchedule(params, req.user!.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function apply(req: Request, res: Response, next: NextFunction) {
  try {
    await autoScheduler.applyAutoSchedule(req.params.id);
    res.json({ message: 'Auto-schedule applied successfully' });
  } catch (error) {
    next(error);
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction) {
  try {
    await autoScheduler.cancelAutoSchedule(req.params.id);
    res.json({ message: 'Auto-schedule cancelled' });
  } catch (error) {
    next(error);
  }
}

export async function history(req: Request, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const result = await autoScheduler.getRunHistory(page, pageSize);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
