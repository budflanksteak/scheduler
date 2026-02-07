import { Request, Response, NextFunction } from 'express';
import { departmentService } from '../services/departmentService.js';

export const departmentController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, pageSize, search, sortBy, sortOrder } = req.query;
      const result = await departmentService.list({
        page: page ? Number(page) : undefined,
        pageSize: pageSize ? Number(pageSize) : undefined,
        search: search as string,
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc',
      });
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const department = await departmentService.getById(req.params.id);
      res.json(department);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const department = await departmentService.create(req.body);
      res.status(201).json(department);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const department = await departmentService.update(req.params.id, req.body);
      res.json(department);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await departmentService.remove(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
