import { Request, Response, NextFunction } from 'express';
import { qualificationService } from '../services/qualificationService.js';

export const qualificationController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, pageSize, search, sortBy, sortOrder } = req.query;
      const result = await qualificationService.list({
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
      const qualification = await qualificationService.getById(req.params.id);
      res.json(qualification);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const qualification = await qualificationService.create(req.body);
      res.status(201).json(qualification);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const qualification = await qualificationService.update(req.params.id, req.body);
      res.json(qualification);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await qualificationService.remove(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
