import { Request, Response, NextFunction } from 'express';
import { jobService } from '../services/jobService.js';

export const jobController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, pageSize, search, sortBy, sortOrder, isActive } = req.query;
      const result = await jobService.list(
        {
          page: page ? Number(page) : undefined,
          pageSize: pageSize ? Number(pageSize) : undefined,
          search: search as string,
          sortBy: sortBy as string,
          sortOrder: sortOrder as 'asc' | 'desc',
        },
        {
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
      const job = await jobService.getById(req.params.id);
      res.json(job);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const job = await jobService.create(req.body);
      res.status(201).json(job);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const job = await jobService.update(req.params.id, req.body);
      res.json(job);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await jobService.remove(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
