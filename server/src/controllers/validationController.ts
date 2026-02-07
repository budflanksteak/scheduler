import type { Request, Response, NextFunction } from 'express';
import { assignmentService } from '../services/assignmentService.js';

export async function validateAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const { employeeId, jobId, date } = req.body;
    const result = await assignmentService.validateAssignment(employeeId, jobId, date);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
