import { Request, Response, NextFunction } from 'express';
import { teamService } from '../services/teamService.js';

export const teamController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, pageSize, search, sortBy, sortOrder, departmentId } = req.query;
      const result = await teamService.list(
        {
          page: page ? Number(page) : undefined,
          pageSize: pageSize ? Number(pageSize) : undefined,
          search: search as string,
          sortBy: sortBy as string,
          sortOrder: sortOrder as 'asc' | 'desc',
        },
        departmentId as string,
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const team = await teamService.getById(req.params.id);
      res.json(team);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const team = await teamService.create(req.body);
      res.status(201).json(team);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const team = await teamService.update(req.params.id, req.body);
      res.json(team);
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await teamService.remove(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
};
