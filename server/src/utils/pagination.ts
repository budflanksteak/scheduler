import type { PaginationInput } from '@worker-scheduler/shared';

export function buildPaginationArgs(input: PaginationInput) {
  const { page, pageSize } = input;
  return {
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function buildPaginatedResponse<T>(data: T[], total: number, input: PaginationInput) {
  return {
    data,
    total,
    page: input.page,
    pageSize: input.pageSize,
    totalPages: Math.ceil(total / input.pageSize),
  };
}
