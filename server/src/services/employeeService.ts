import { prisma } from '../db.js';
import { NotFoundError, ConflictError } from '../utils/errors.js';
import { buildPaginationArgs, buildPaginatedResponse } from '../utils/pagination.js';
import { hashPassword } from '../utils/password.js';

interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface EmployeeFilters {
  teamId?: string;
  departmentId?: string;
  isActive?: boolean;
}

interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  teamId: string;
  hireDate?: string | Date;
  qualificationIds?: string[];
}

interface UpdateEmployeeInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  teamId?: string;
  hireDate?: string | Date;
  qualificationIds?: string[];
}

interface UnavailabilityInput {
  startDate: string | Date;
  endDate: string | Date;
  reason?: string;
  type: string;
}

export const employeeService = {
  async list(pagination: PaginationParams, filters: EmployeeFilters = {}) {
    const { skip, take, orderBy } = buildPaginationArgs(pagination);

    const where: Record<string, unknown> = {};

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    } else {
      where.isActive = true;
    }

    if (filters.teamId) {
      where.teamId = filters.teamId;
    }

    if (filters.departmentId) {
      where.team = { departmentId: filters.departmentId };
    }

    if (pagination.search) {
      where.OR = [
        { firstName: { contains: pagination.search, mode: 'insensitive' } },
        { lastName: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          user: {
            select: { email: true },
          },
          team: {
            include: {
              department: {
                select: { name: true },
              },
            },
          },
          _count: {
            select: { qualifications: true },
          },
        },
      }),
      prisma.employee.count({ where }),
    ]);

    return buildPaginatedResponse(employees, total, pagination);
  },

  async getById(id: string) {
    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, email: true, role: true },
        },
        team: {
          include: {
            department: true,
          },
        },
        qualifications: {
          include: {
            qualification: true,
          },
        },
        unavailability: true,
      },
    });

    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    return employee;
  },

  async create(data: CreateEmployeeInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictError('A user with this email already exists');
    }

    const hashedPassword = await hashPassword('changeme123');

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          password: hashedPassword,
          role: 'EMPLOYEE',
        },
      });

      const employee = await tx.employee.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          teamId: data.teamId,
          hireDate: data.hireDate ? new Date(data.hireDate) : new Date(),
          userId: user.id,
          ...(data.qualificationIds && data.qualificationIds.length > 0
            ? {
                qualifications: {
                  create: data.qualificationIds.map((qualificationId) => ({
                    qualificationId,
                  })),
                },
              }
            : {}),
        },
        include: {
          user: {
            select: { id: true, email: true, role: true },
          },
          team: {
            include: { department: true },
          },
          qualifications: {
            include: { qualification: true },
          },
        },
      });

      return employee;
    });

    return result;
  },

  async update(id: string, data: UpdateEmployeeInput) {
    const employee = await prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    const { qualificationIds, ...employeeData } = data;

    const updateData: Record<string, unknown> = { ...employeeData };

    if (updateData.hireDate) {
      updateData.hireDate = new Date(updateData.hireDate as string);
    }

    if (qualificationIds !== undefined) {
      await prisma.employeeQualification.deleteMany({
        where: { employeeId: id },
      });

      if (qualificationIds.length > 0) {
        await prisma.employeeQualification.createMany({
          data: qualificationIds.map((qualificationId) => ({
            employeeId: id,
            qualificationId,
          })),
        });
      }
    }

    return prisma.employee.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: { id: true, email: true, role: true },
        },
        team: {
          include: { department: true },
        },
        qualifications: {
          include: { qualification: true },
        },
      },
    });
  },

  async remove(id: string) {
    const employee = await prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    return prisma.employee.update({
      where: { id },
      data: { isActive: false },
    });
  },

  async addUnavailability(employeeId: string, data: UnavailabilityInput) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    return prisma.unavailability.create({
      data: {
        employeeId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        reason: data.reason,
        type: data.type,
      },
    });
  },

  async removeUnavailability(id: string) {
    const unavailability = await prisma.unavailability.findUnique({
      where: { id },
    });

    if (!unavailability) {
      throw new NotFoundError('Unavailability record not found');
    }

    return prisma.unavailability.delete({
      where: { id },
    });
  },

  async getAssignmentHistory(employeeId: string, startDate: Date, endDate: Date) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    return prisma.assignment.findMany({
      where: {
        employeeId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        job: true,
        shift: true,
      },
      orderBy: { date: 'asc' },
    });
  },

  async getAssignmentCounts(employeeId: string) {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    const counts = await prisma.assignment.groupBy({
      by: ['jobId'],
      where: { employeeId },
      _count: {
        id: true,
      },
    });

    const jobIds = counts.map((c) => c.jobId);
    const jobs = await prisma.job.findMany({
      where: { id: { in: jobIds } },
    });

    const jobMap = new Map(jobs.map((j) => [j.id, j]));

    return counts.map((c) => ({
      job: jobMap.get(c.jobId),
      count: c._count.id,
    }));
  },
};
