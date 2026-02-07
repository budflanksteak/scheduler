import { prisma } from '../db.js';
import { NotFoundError, ConflictError } from '../utils/errors.js';
import type { AssignmentStatus } from '@worker-scheduler/shared';

interface AssignmentFilters {
  date?: string;
  startDate?: string;
  endDate?: string;
  employeeId?: string;
  jobId?: string;
  status?: string;
}

interface CreateAssignmentInput {
  employeeId: string;
  jobId: string;
  date: string;
  status?: AssignmentStatus;
}

interface UpdateAssignmentInput {
  status?: AssignmentStatus;
  jobId?: string;
  date?: string;
}

export const assignmentService = {
  async list(filters: AssignmentFilters = {}) {
    const where: Record<string, unknown> = {};

    if (filters.date) {
      where.date = new Date(filters.date);
    } else if (filters.startDate || filters.endDate) {
      const dateFilter: Record<string, Date> = {};
      if (filters.startDate) {
        dateFilter.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        dateFilter.lte = new Date(filters.endDate);
      }
      where.date = dateFilter;
    }

    if (filters.employeeId) {
      where.employeeId = filters.employeeId;
    }

    if (filters.jobId) {
      where.jobId = filters.jobId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    const assignments = await prisma.assignment.findMany({
      where,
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
          },
        },
      },
      orderBy: [{ date: 'asc' }, { job: { startTime: 'asc' } }],
    });

    return assignments;
  },

  async getById(id: string) {
    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        job: true,
      },
    });

    if (!assignment) {
      throw new NotFoundError('Assignment not found');
    }

    return assignment;
  },

  async create(data: CreateAssignmentInput) {
    // Check for conflicts: same employee + date + overlapping job times
    const job = await prisma.job.findUnique({
      where: { id: data.jobId },
    });

    if (!job) {
      throw new NotFoundError('Job not found');
    }

    const existingAssignments = await prisma.assignment.findMany({
      where: {
        employeeId: data.employeeId,
        date: new Date(data.date),
        status: { not: 'CANCELLED' },
      },
      include: { job: true },
    });

    for (const existing of existingAssignments) {
      if (existing.jobId === data.jobId) {
        throw new ConflictError(
          'Employee is already assigned to this job on this date',
        );
      }

      // Check for time overlap
      if (
        existing.job.startTime < job.endTime &&
        existing.job.endTime > job.startTime
      ) {
        throw new ConflictError(
          `Employee has a conflicting assignment (${existing.job.name}) with overlapping times on this date`,
        );
      }
    }

    return prisma.assignment.create({
      data: {
        employeeId: data.employeeId,
        jobId: data.jobId,
        date: new Date(data.date),
        status: data.status || 'SCHEDULED',
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        job: true,
      },
    });
  },

  async batchCreate(assignments: CreateAssignmentInput[]) {
    const result = await prisma.$transaction(async (tx) => {
      const created = [];

      for (const data of assignments) {
        const assignment = await tx.assignment.create({
          data: {
            employeeId: data.employeeId,
            jobId: data.jobId,
            date: new Date(data.date),
            status: data.status || 'SCHEDULED',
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
              },
            },
          },
        });

        created.push(assignment);
      }

      return created;
    });

    return result;
  },

  async update(id: string, data: UpdateAssignmentInput) {
    const assignment = await prisma.assignment.findUnique({
      where: { id },
    });

    if (!assignment) {
      throw new NotFoundError('Assignment not found');
    }

    const updateData: Record<string, unknown> = {};

    if (data.status) {
      updateData.status = data.status;
    }

    if (data.jobId) {
      updateData.jobId = data.jobId;
    }

    if (data.date) {
      updateData.date = new Date(data.date);
    }

    return prisma.assignment.update({
      where: { id },
      data: updateData,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        job: true,
      },
    });
  },

  async remove(id: string) {
    const assignment = await prisma.assignment.findUnique({
      where: { id },
    });

    if (!assignment) {
      throw new NotFoundError('Assignment not found');
    }

    return prisma.assignment.delete({
      where: { id },
    });
  },

  async batchDelete(ids: string[]) {
    const result = await prisma.$transaction(async (tx) => {
      const deleted = await tx.assignment.deleteMany({
        where: {
          id: { in: ids },
        },
      });

      return deleted;
    });

    return result;
  },

  async validateAssignment(
    employeeId: string,
    jobId: string,
    date: string,
  ): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];

    // 1. Check job exists and get its details
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        allowedDays: true,
        qualifications: {
          where: { isRequired: true },
          include: { qualification: true },
        },
      },
    });

    if (!job) {
      return { valid: false, errors: ['Job not found'] };
    }

    // 2. Check job runs on that day of week
    const dateObj = new Date(date);
    // getDay() returns 0=Sunday, 1=Monday, ..., 6=Saturday
    // Our system uses 0=Monday, ..., 6=Sunday
    const jsDay = dateObj.getUTCDay();
    const dayOfWeek = jsDay === 0 ? 6 : jsDay - 1;

    const allowedDayNumbers = job.allowedDays.map((d) => d.dayOfWeek);
    if (!allowedDayNumbers.includes(dayOfWeek)) {
      errors.push(
        `Job "${job.name}" does not run on this day of the week`,
      );
    }

    // 3. Check employee exists
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        qualifications: true,
      },
    });

    if (!employee) {
      return { valid: false, errors: ['Employee not found'] };
    }

    // 4. Check employee has required qualifications
    const employeeQualIds = employee.qualifications.map(
      (eq) => eq.qualificationId,
    );

    for (const jq of job.qualifications) {
      if (!employeeQualIds.includes(jq.qualificationId)) {
        errors.push(
          `Employee is missing required qualification: ${jq.qualification.name}`,
        );
      }
    }

    // 5. Check employee isn't unavailable
    const unavailability = await prisma.employeeUnavailability.findFirst({
      where: {
        employeeId,
        startDate: { lte: dateObj },
        endDate: { gte: dateObj },
      },
    });

    if (unavailability) {
      errors.push('Employee is unavailable on this date');
    }

    // 6. Check not already assigned to overlapping job
    const existingAssignments = await prisma.assignment.findMany({
      where: {
        employeeId,
        date: dateObj,
        status: { not: 'CANCELLED' },
      },
      include: { job: true },
    });

    for (const existing of existingAssignments) {
      if (existing.jobId === jobId) {
        errors.push('Employee is already assigned to this job on this date');
        break;
      }

      if (
        existing.job.startTime < job.endTime &&
        existing.job.endTime > job.startTime
      ) {
        errors.push(
          `Employee has a conflicting assignment (${existing.job.name}) with overlapping times`,
        );
      }
    }

    return { valid: errors.length === 0, errors };
  },
};
