import { Request, Response, NextFunction } from 'express';
import { assignmentService } from '../services/assignmentService.js';

export const assignmentController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { date, startDate, endDate, employeeId, jobId, status } = req.query;
      const result = await assignmentService.list({
        date: date as string,
        startDate: startDate as string,
        endDate: endDate as string,
        employeeId: employeeId as string,
        jobId: jobId as string,
        status: status as string,
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const assignment = await assignmentService.getById(req.params.id);
      res.json(assignment);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const assignment = await assignmentService.create(req.body);
      res.status(201).json(assignment);
    } catch (error) {
      next(error);
    }
  },

  async batchCreate(req: Request, res: Response, next: NextFunction) {
    try {
      const assignments = await assignmentService.batchCreate(req.body.assignments);
      res.status(201).json(assignments);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const assignment = await assignmentService.update(req.params.id, req.body);
      res.json(assignment);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await assignmentService.remove(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },

  async batchDelete(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await assignmentService.batchDelete(req.body.ids);
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
};
