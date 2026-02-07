import { z } from 'zod';
import { Role, AssignmentStatus, DayOfWeek } from './types.js';

// Auth
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

// Department
export const createDepartmentSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color'),
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

// Team
export const createTeamSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  departmentId: z.string().uuid(),
});

export const updateTeamSchema = createTeamSchema.partial();

// Qualification
export const createQualificationSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  code: z.string().min(1, 'Code is required').max(20).toUpperCase(),
  description: z.string().max(500).optional(),
});

export const updateQualificationSchema = createQualificationSchema.partial();

// Employee
export const createEmployeeSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: z.string().email('Invalid email address'),
  phone: z.string().max(20).optional(),
  teamId: z.string().uuid().optional().nullable(),
  hireDate: z.string().datetime().optional(),
  qualificationIds: z.array(z.string().uuid()).optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial().omit({ email: true });

// Employee Unavailability
export const createUnavailabilitySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  reason: z.string().max(200).optional(),
});

// Job
export const createJobSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  code: z.string().min(1, 'Code is required').max(20).toUpperCase(),
  description: z.string().max(500).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Must be HH:MM format'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Must be HH:MM format'),
  minEmployees: z.number().int().min(0).default(1),
  maxEmployees: z.number().int().min(1).default(10),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color'),
  allowedDays: z.array(z.nativeEnum(DayOfWeek)).min(1, 'At least one day required'),
  qualificationIds: z.array(z.string().uuid()).optional(),
});

export const updateJobSchema = createJobSchema.partial();

// Assignment
export const createAssignmentSchema = z.object({
  employeeId: z.string().uuid(),
  jobId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  status: z.nativeEnum(AssignmentStatus).default(AssignmentStatus.SCHEDULED),
});

export const batchCreateAssignmentsSchema = z.object({
  assignments: z.array(createAssignmentSchema).min(1).max(500),
});

export const updateAssignmentSchema = z.object({
  status: z.nativeEnum(AssignmentStatus).optional(),
  jobId: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD').optional(),
});

// Auto-schedule
export const autoScheduleSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  departmentId: z.string().uuid().optional(),
  teamId: z.string().uuid().optional(),
  jobIds: z.array(z.string().uuid()).optional(),
});

// Pagination
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

// Validation request
export const validateAssignmentSchema = z.object({
  employeeId: z.string().uuid(),
  jobId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type CreateQualificationInput = z.infer<typeof createQualificationSchema>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentSchema>;
export type AutoScheduleInput = z.infer<typeof autoScheduleSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
