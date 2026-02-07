import { prisma } from '../db.js';
import { NotFoundError, ConflictError } from '../utils/errors.js';
import { buildPaginationArgs, buildPaginatedResponse } from '../utils/pagination.js';

interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface CreateDepartmentInput {
  name: string;
  description?: string;
}

interface UpdateDepartmentInput {
  name?: string;
  description?: string;
}

export const departmentService = {
  async list(pagination: PaginationParams) {
    const { skip, take, orderBy } = buildPaginationArgs(pagination);

    const where: Record<string, unknown> = {
      isActive: true,
    };

    if (pagination.search) {
      where.name = { contains: pagination.search, mode: 'insensitive' };
    }

    const [departments, total] = await Promise.all([
      prisma.department.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          _count: {
            select: { teams: true },
          },
        },
      }),
      prisma.department.count({ where }),
    ]);

    return buildPaginatedResponse(departments, total, pagination);
  },

  async getById(id: string) {
    const department = await prisma.department.findUnique({
      where: { id },
      include: {
        teams: {
          where: { isActive: true },
        },
      },
    });

    if (!department) {
      throw new NotFoundError('Department not found');
    }

    return department;
  },

  async create(data: CreateDepartmentInput) {
    const existing = await prisma.department.findFirst({
      where: { name: data.name, isActive: true },
    });

    if (existing) {
      throw new ConflictError('A department with this name already exists');
    }

    return prisma.department.create({
      data,
    });
  },

  async update(id: string, data: UpdateDepartmentInput) {
    const department = await prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundError('Department not found');
    }

    if (data.name) {
      const existing = await prisma.department.findFirst({
        where: {
          name: data.name,
          isActive: true,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictError('A department with this name already exists');
      }
    }

    return prisma.department.update({
      where: { id },
      data,
    });
  },

  async remove(id: string) {
    const department = await prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundError('Department not found');
    }

    return prisma.department.update({
      where: { id },
      data: { isActive: false },
    });
  },
};
