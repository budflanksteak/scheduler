import { prisma } from '../db.js';
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  parseISO,
} from 'date-fns';
import type { DaySchedule, ScheduleSlot, ScheduleAssignment, AssignmentStatus } from '@worker-scheduler/shared';

async function buildScheduleForRange(
  startDate: Date,
  endDate: Date,
): Promise<DaySchedule[]> {
  // Get all assignments in the range with their job and employee details
  const assignments = await prisma.assignment.findMany({
    where: {
      date: {
        gte: startDate,
        lte: endDate,
      },
      status: { not: 'CANCELLED' },
    },
    include: {
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      job: {
        select: {
          id: true,
          name: true,
          code: true,
          color: true,
          startTime: true,
          endTime: true,
          minEmployees: true,
          maxEmployees: true,
        },
      },
    },
    orderBy: [{ date: 'asc' }, { job: { startTime: 'asc' } }],
  });

  // Get all active jobs that run on days in this range
  const activeJobs = await prisma.job.findMany({
    where: { isActive: true },
    include: {
      allowedDays: true,
    },
  });

  // Generate the list of dates in the range
  const dates = eachDayOfInterval({ start: startDate, end: endDate });

  // Group assignments by date and job
  const assignmentMap = new Map<string, Map<string, typeof assignments>>();

  for (const assignment of assignments) {
    const dateKey = format(assignment.date, 'yyyy-MM-dd');
    if (!assignmentMap.has(dateKey)) {
      assignmentMap.set(dateKey, new Map());
    }
    const jobMap = assignmentMap.get(dateKey)!;
    if (!jobMap.has(assignment.jobId)) {
      jobMap.set(assignment.jobId, []);
    }
    jobMap.get(assignment.jobId)!.push(assignment);
  }

  // Build schedule for each date
  const schedule: DaySchedule[] = dates.map((date) => {
    const dateKey = format(date, 'yyyy-MM-dd');
    // getDay() returns 0=Sunday, 1=Monday, ..., 6=Saturday
    // Our system uses 0=Monday, ..., 6=Sunday
    const jsDay = date.getDay();
    const dayOfWeek = jsDay === 0 ? 6 : jsDay - 1;

    // Get jobs that run on this day of week
    const jobsForDay = activeJobs.filter((job) =>
      job.allowedDays.some((ad) => ad.dayOfWeek === dayOfWeek),
    );

    const jobAssignments = assignmentMap.get(dateKey) || new Map();

    const slots: ScheduleSlot[] = jobsForDay.map((job) => {
      const jobAssigns = jobAssignments.get(job.id) || [];

      const scheduleAssignments: ScheduleAssignment[] = jobAssigns.map(
        (a) => ({
          id: a.id,
          employeeId: a.employee.id,
          employeeName: `${a.employee.firstName} ${a.employee.lastName}`,
          status: a.status as AssignmentStatus,
        }),
      );

      return {
        jobId: job.id,
        jobName: job.name,
        jobCode: job.code,
        jobColor: job.color,
        startTime: job.startTime,
        endTime: job.endTime,
        minEmployees: job.minEmployees,
        maxEmployees: job.maxEmployees,
        assignments: scheduleAssignments,
      };
    });

    return {
      date: dateKey,
      slots,
    };
  });

  return schedule;
}

export const scheduleService = {
  async getDaySchedule(date: string): Promise<DaySchedule> {
    const dateObj = parseISO(date);
    const schedules = await buildScheduleForRange(dateObj, dateObj);
    return schedules[0] || { date, slots: [] };
  },

  async getWeekSchedule(date: string): Promise<DaySchedule[]> {
    const dateObj = parseISO(date);
    const weekStart = startOfWeek(dateObj, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(dateObj, { weekStartsOn: 1 });
    return buildScheduleForRange(weekStart, weekEnd);
  },

  async getMonthSchedule(
    year: number,
    month: number,
  ): Promise<DaySchedule[]> {
    const dateObj = new Date(year, month - 1, 1);
    const monthStart = startOfMonth(dateObj);
    const monthEnd = endOfMonth(dateObj);
    return buildScheduleForRange(monthStart, monthEnd);
  },

  async getRangeSchedule(
    startDate: string,
    endDate: string,
  ): Promise<DaySchedule[]> {
    return buildScheduleForRange(parseISO(startDate), parseISO(endDate));
  },

  async getMySchedule(
    employeeId: string,
    startDate: string,
    endDate: string,
  ) {
    const assignments = await prisma.assignment.findMany({
      where: {
        employeeId,
        date: {
          gte: parseISO(startDate),
          lte: parseISO(endDate),
        },
      },
      include: {
        job: {
          select: {
            id: true,
            name: true,
            code: true,
            color: true,
            startTime: true,
            endTime: true,
          },
        },
      },
      orderBy: [{ date: 'asc' }, { job: { startTime: 'asc' } }],
    });

    // Group by date
    const grouped = new Map<string, typeof assignments>();

    for (const assignment of assignments) {
      const dateKey = format(assignment.date, 'yyyy-MM-dd');
      if (!grouped.has(dateKey)) {
        grouped.set(dateKey, []);
      }
      grouped.get(dateKey)!.push(assignment);
    }

    // Convert to array of day entries
    return Array.from(grouped.entries()).map(([date, dayAssignments]) => ({
      date,
      assignments: dayAssignments.map((a) => ({
        id: a.id,
        jobId: a.job.id,
        jobName: a.job.name,
        jobCode: a.job.code,
        jobColor: a.job.color,
        startTime: a.job.startTime,
        endTime: a.job.endTime,
        status: a.status,
      })),
    }));
  },
};
