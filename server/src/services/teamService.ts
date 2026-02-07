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

interface CreateTeamInput {
  name: string;
  departmentId: string;
  description?: string;
}

interface UpdateTeamInput {
  name?: string;
  departmentId?: string;
  description?: string;
}

export const teamService = {
  async list(pagination: PaginationParams, departmentId?: string) {
    const { skip, take, orderBy } = buildPaginationArgs(pagination);

    const where: Record<string, unknown> = {
      isActive: true,
    };

    if (departmentId) {
      where.departmentId = departmentId;
    }

    if (pagination.search) {
      where.name = { contains: pagination.search, mode: 'insensitive' };
    }

    const [teams, total] = await Promise.all([
      prisma.team.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          department: true,
          _count: {
            select: { employees: true },
          },
        },
      }),
      prisma.team.count({ where }),
    ]);

    return buildPaginatedResponse(teams, total, pagination);
  },

  async getById(id: string) {
    const team = await prisma.team.findUnique({
      where: { id },
      include: {
        department: true,
        _count: {
          select: { employees: true },
        },
      },
    });

    if (!team) {
      throw new NotFoundError('Team not found');
    }

    return team;
  },

  async create(data: CreateTeamInput) {
    const existing = await prisma.team.findFirst({
      where: {
        name: data.name,
        departmentId: data.departmentId,
        isActive: true,
      },
    });

    if (existing) {
      throw new ConflictError('A team with this name already exists in this department');
    }

    return prisma.team.create({
      data,
      include: {
        department: true,
      },
    });
  },

  async update(id: string, data: UpdateTeamInput) {
    const team = await prisma.team.findUnique({
      where: { id },
    });

    if (!team) {
      throw new NotFoundError('Team not found');
    }

    if (data.name || data.departmentId) {
      const existing = await prisma.team.findFirst({
        where: {
          name: data.name ?? team.name,
          departmentId: data.departmentId ?? team.departmentId,
          isActive: true,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictError('A team with this name already exists in this department');
      }
    }

    return prisma.team.update({
      where: { id },
      data,
      include: {
        department: true,
      },
    });
  },

  async remove(id: string) {
    const team = await prisma.team.findUnique({
      where: { id },
    });

    if (!team) {
      throw new NotFoundError('Team not found');
    }

    return prisma.team.update({
      where: { id },
      data: { isActive: false },
    });
  },
};
