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

interface JobFilters {
  isActive?: boolean;
}

interface CreateJobInput {
  name: string;
  code: string;
  description?: string;
  startTime: string;
  endTime: string;
  minEmployees?: number;
  maxEmployees?: number;
  color: string;
  allowedDays: number[];
  qualificationIds?: string[];
}

interface UpdateJobInput {
  name?: string;
  code?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  minEmployees?: number;
  maxEmployees?: number;
  color?: string;
  isActive?: boolean;
  allowedDays?: number[];
  qualificationIds?: string[];
}

export const jobService = {
  async list(pagination: PaginationParams, filters: JobFilters = {}) {
    const { skip, take, orderBy } = buildPaginationArgs(pagination);

    const where: Record<string, unknown> = {};

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    } else {
      where.isActive = true;
    }

    if (pagination.search) {
      where.OR = [
        { name: { contains: pagination.search, mode: 'insensitive' } },
        { code: { contains: pagination.search, mode: 'insensitive' } },
      ];
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          allowedDays: true,
          _count: {
            select: {
              qualifications: true,
              assignments: true,
            },
          },
        },
      }),
      prisma.job.count({ where }),
    ]);

    return buildPaginatedResponse(jobs, total, pagination);
  },

  async getById(id: string) {
    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        allowedDays: true,
        qualifications: {
          include: {
            qualification: true,
          },
        },
      },
    });

    if (!job) {
      throw new NotFoundError('Job not found');
    }

    return job;
  },

  async create(data: CreateJobInput) {
    const existing = await prisma.job.findUnique({
      where: { code: data.code },
    });

    if (existing) {
      throw new ConflictError('A job with this code already exists');
    }

    const { allowedDays, qualificationIds, ...jobData } = data;

    const result = await prisma.$transaction(async (tx) => {
      const job = await tx.job.create({
        data: {
          ...jobData,
          allowedDays: {
            create: allowedDays.map((dayOfWeek) => ({
              dayOfWeek,
            })),
          },
          ...(qualificationIds && qualificationIds.length > 0
            ? {
                qualifications: {
                  create: qualificationIds.map((qualificationId) => ({
                    qualificationId,
                  })),
                },
              }
            : {}),
        },
        include: {
          allowedDays: true,
          qualifications: {
            include: {
              qualification: true,
            },
          },
        },
      });

      return job;
    });

    return result;
  },

  async update(id: string, data: UpdateJobInput) {
    const job = await prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      throw new NotFoundError('Job not found');
    }

    if (data.code) {
      const existing = await prisma.job.findFirst({
        where: {
          code: data.code,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictError('A job with this code already exists');
      }
    }

    const { allowedDays, qualificationIds, ...jobData } = data;

    const result = await prisma.$transaction(async (tx) => {
      if (allowedDays !== undefined) {
        await tx.jobAllowedDay.deleteMany({
          where: { jobId: id },
        });

        if (allowedDays.length > 0) {
          await tx.jobAllowedDay.createMany({
            data: allowedDays.map((dayOfWeek) => ({
              jobId: id,
              dayOfWeek,
            })),
          });
        }
      }

      if (qualificationIds !== undefined) {
        await tx.jobQualification.deleteMany({
          where: { jobId: id },
        });

        if (qualificationIds.length > 0) {
          await tx.jobQualification.createMany({
            data: qualificationIds.map((qualificationId) => ({
              jobId: id,
              qualificationId,
            })),
          });
        }
      }

      const updated = await tx.job.update({
        where: { id },
        data: jobData,
        include: {
          allowedDays: true,
          qualifications: {
            include: {
              qualification: true,
            },
          },
        },
      });

      return updated;
    });

    return result;
  },

  async remove(id: string) {
    const job = await prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      throw new NotFoundError('Job not found');
    }

    return prisma.job.update({
      where: { id },
      data: { isActive: false },
    });
  },
};
