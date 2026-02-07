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

interface CreateQualificationInput {
  name: string;
  code: string;
  description?: string;
}

interface UpdateQualificationInput {
  name?: string;
  code?: string;
  description?: string;
}

export const qualificationService = {
  async list(pagination: PaginationParams) {
    const { skip, take, orderBy } = buildPaginationArgs(pagination);

    const where: Record<string, unknown> = {};

    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { code: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const [qualifications, total] = await Promise.all([
      prisma.qualification.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          _count: {
            select: { employees: true },
          },
        },
      }),
      prisma.qualification.count({ where }),
    ]);

    return buildPaginatedResponse(qualifications, total, pagination);
  },

  async getById(id: string) {
    const qualification = await prisma.qualification.findUnique({
      where: { id },
      include: {
        _count: {
          select: { employees: true },
        },
      },
    });

    if (!qualification) {
      throw new NotFoundError('Qualification not found');
    }

    return qualification;
  },

  async create(data: CreateQualificationInput) {
    const existing = await prisma.qualification.findUnique({
      where: { code: data.code },
    });

    if (existing) {
      throw new ConflictError('A qualification with this code already exists');
    }

    return prisma.qualification.create({
      data,
    });
  },

  async update(id: string, data: UpdateQualificationInput) {
    const qualification = await prisma.qualification.findUnique({
      where: { id },
    });

    if (!qualification) {
      throw new NotFoundError('Qualification not found');
    }

    if (data.code) {
      const existing = await prisma.qualification.findFirst({
        where: {
          code: data.code,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictError('A qualification with this code already exists');
      }
    }

    return prisma.qualification.update({
      where: { id },
      data,
    });
  },

  async remove(id: string) {
    const qualification = await prisma.qualification.findUnique({
      where: { id },
    });

    if (!qualification) {
      throw new NotFoundError('Qualification not found');
    }

    return prisma.qualification.delete({
      where: { id },
    });
  },
};
