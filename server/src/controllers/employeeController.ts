import { Request, Response, NextFunction } from 'express';
import { employeeService } from '../services/employeeService.js';

export const employeeController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, pageSize, search, sortBy, sortOrder, teamId, departmentId, isActive } =
        req.query;
      const result = await employeeService.list(
        {
          page: page ? Number(page) : undefined,
          pageSize: pageSize ? Number(pageSize) : undefined,
          search: search as string,
          sortBy: sortBy as string,
          sortOrder: sortOrder as 'asc' | 'desc',
        },
        {
          teamId: teamId as string,
          departmentId: departmentId as string,
          isActive: isActive !== undefined ? isActive === 'true' : undefined,
        },
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const employee = await employeeService.getById(req.params.id);
      res.json(employee);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const employee = await employeeService.create(req.body);
      res.status(201).json(employee);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const employee = await employeeService.update(req.params.id, req.body);
      res.json(employee);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await employeeService.remove(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },

  async addUnavailability(req: Request, res: Response, next: NextFunction) {
    try {
      const unavailability = await employeeService.addUnavailability(req.params.id, req.body);
      res.status(201).json(unavailability);
    } catch (error) {
      next(error);
    }
  },

  async removeUnavailability(req: Request, res: Response, next: NextFunction) {
    try {
      await employeeService.removeUnavailability(req.params.unavailabilityId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },

  async getAssignmentHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const { startDate, endDate } = req.query;
      const assignments = await employeeService.getAssignmentHistory(
        req.params.id,
        new Date(startDate as string),
        new Date(endDate as string),
      );
      res.json(assignments);
    } catch (error) {
      next(error);
    }
  },

  async getAssignmentCounts(req: Request, res: Response, next: NextFunction) {
    try {
      const counts = await employeeService.getAssignmentCounts(req.params.id);
      res.json(counts);
    } catch (error) {
      next(error);
    }
  },
};
