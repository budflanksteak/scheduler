export enum Role {
  EMPLOYEE = 'EMPLOYEE',
  ADMIN = 'ADMIN',
}

export enum AssignmentStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum DayOfWeek {
  MONDAY = 0,
  TUESDAY = 1,
  WEDNESDAY = 2,
  THURSDAY = 3,
  FRIDAY = 4,
  SATURDAY = 5,
  SUNDAY = 6,
}

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export type CalendarView = 'day' | 'week' | 'month' | 'multi-month';

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, string[]>;
}

export interface AuthTokens {
  accessToken: string;
}

export interface UserPayload {
  id: string;
  email: string;
  role: Role;
  employeeId?: string;
}

export interface ScheduleSlot {
  jobId: string;
  jobName: string;
  jobCode: string;
  jobColor: string;
  startTime: string;
  endTime: string;
  minEmployees: number;
  maxEmployees: number;
  assignments: ScheduleAssignment[];
}

export interface ScheduleAssignment {
  id: string;
  employeeId: string;
  employeeName: string;
  status: AssignmentStatus;
}

export interface DaySchedule {
  date: string;
  slots: ScheduleSlot[];
}

export interface FairnessReport {
  employeeId: string;
  employeeName: string;
  totalAssignments: number;
  assignmentsByJob: Record<string, number>;
  fairnessScore: number;
}

export interface AutoSchedulePreview {
  runId: string;
  assignments: Array<{
    employeeId: string;
    employeeName: string;
    jobId: string;
    jobName: string;
    date: string;
  }>;
  warnings: string[];
  fairnessReport: FairnessReport[];
  stats: {
    totalSlots: number;
    filledSlots: number;
    understaffedSlots: number;
  };
}
