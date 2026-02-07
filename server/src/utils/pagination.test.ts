import { describe, it, expect } from 'vitest';
import { buildPaginationArgs, buildPaginatedResponse } from './pagination';

describe('buildPaginationArgs', () => {
  it('calculates correct skip and take for first page', () => {
    const result = buildPaginationArgs({ page: 1, pageSize: 10 });
    expect(result).toEqual({ skip: 0, take: 10 });
  });

  it('calculates correct skip and take for second page', () => {
    const result = buildPaginationArgs({ page: 2, pageSize: 10 });
    expect(result).toEqual({ skip: 10, take: 10 });
  });

  it('calculates correct skip and take for arbitrary page', () => {
    const result = buildPaginationArgs({ page: 5, pageSize: 25 });
    expect(result).toEqual({ skip: 100, take: 25 });
  });
});

describe('buildPaginatedResponse', () => {
  it('builds correct response for first page', () => {
    const data = [{ id: 1 }, { id: 2 }];
    const result = buildPaginatedResponse(data, 50, { page: 1, pageSize: 10 });

    expect(result).toEqual({
      data,
      total: 50,
      page: 1,
      pageSize: 10,
      totalPages: 5,
    });
  });

  it('calculates totalPages correctly with partial last page', () => {
    const data = [{ id: 1 }];
    const result = buildPaginatedResponse(data, 23, { page: 3, pageSize: 10 });

    expect(result.totalPages).toBe(3);
  });

  it('handles empty data', () => {
    const result = buildPaginatedResponse([], 0, { page: 1, pageSize: 10 });

    expect(result).toEqual({
      data: [],
      total: 0,
      page: 1,
      pageSize: 10,
      totalPages: 0,
    });
  });
});
