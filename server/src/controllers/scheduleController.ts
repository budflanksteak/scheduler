import { Request, Response, NextFunction } from 'express';
import { scheduleService } from '../services/scheduleService.js';

export const scheduleController = {
  async getDaySchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const schedule = await scheduleService.getDaySchedule(req.params.date);
      res.json(schedule);
    } catch (error) {
      next(error);
    }
  },

  async getWeekSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const schedule = await scheduleService.getWeekSchedule(req.params.date);
      res.json(schedule);
    } catch (error) {
      next(error);
    }
  },

  async getMonthSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const year = Number(req.params.year);
      const month = Number(req.params.month);
      const schedule = await scheduleService.getMonthSchedule(year, month);
      res.json(schedule);
    } catch (error) {
      next(error);
    }
  },

  async getRangeSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const { start, end } = req.query;
      const schedule = await scheduleService.getRangeSchedule(
        start as string,
        end as string,
      );
      res.json(schedule);
    } catch (error) {
      next(error);
    }
  },

  async getMySchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const { start, end } = req.query;
      const employeeId = req.user!.employeeId!;
      const schedule = await scheduleService.getMySchedule(
        employeeId,
        start as string,
        end as string,
      );
      res.json(schedule);
    } catch (error) {
      next(error);
    }
  },
};
