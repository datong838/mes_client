import { describe, expect, it, vi } from 'vitest';
import {
  EngineeringTaskRouteError,
  fetchEngineeringTaskRoutes,
  validateListResult,
  validateQuery,
  type ApiClientLike,
  type EngineeringTaskRouteListResult,
} from './engineeringTaskRoute.js';

function createClient(result: unknown): ApiClientLike {
  return {
    get: vi.fn(async () => result),
  } as unknown as ApiClientLike;
}

const sampleResult: EngineeringTaskRouteListResult = {
  total: 1,
  items: [
    {
      id: 'route-1',
      taskNo: 'TASK-0001',
      customerProject: '客户工程A',
      productSpec: '规格-100',
      processMaterial: '用料-铝板',
      routeName: '标准路线',
      status: 'released',
      updatedAt: '2024-05-01T10:00:00.000Z',
    },
  ],
};

describe('validateQuery', () => {
  it('normalizes a valid query with defaults', () => {
    const normalized = validateQuery({ keyword: '  TASK  ', status: 'draft' });
    expect(normalized).toEqual({ keyword: 'TASK', status: 'draft', page: 1, pageSize: 20 });
  });

  it('rejects an invalid status', () => {
    expect(() =>
      validateQuery({ status: 'unknown' as unknown as 'draft' }),
    ).toThrowError(EngineeringTaskRouteError);
  });

  it('rejects an out-of-range pageSize', () => {
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(/pageSize/);
  });
});

describe('validateListResult', () => {
  it('accepts a well-formed payload', () => {
    expect(validateListResult(sampleResult)).toEqual(sampleResult);
  });

  it('rejects a payload without items array', () => {
    expect(() => validateListResult({ total: 0 })).toThrowError(/items/);
  });

  it('rejects an item with missing fields', () => {
    expect(() =>
      validateListResult({ total: 1, items: [{ id: 'x' }] }),
    ).toThrowError(/taskNo/);
  });
});

describe('fetchEngineeringTaskRoutes', () => {
  it('fetches and validates a real API response', async () => {
    const client = createClient(sampleResult);
    const result = await fetchEngineeringTaskRoutes(client, { keyword: 'TASK' });
    expect(result.total).toBe(1);
    expect(result.items[0]?.taskNo).toBe('TASK-0001');
    expect(client.get).toHaveBeenCalledWith('/api/d/page/engineeringTaskRoute', {
      keyword: 'TASK',
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('rejects invalid query before hitting the API', async () => {
    const client = createClient(sampleResult);
    await expect(
      fetchEngineeringTaskRoutes(client, { page: -1 }),
    ).rejects.toMatchObject({ code: 'INVALID_QUERY' });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated identical submissions', async () => {
    const client = createClient(sampleResult);
    const first = await fetchEngineeringTaskRoutes(client, { keyword: 'TASK', page: 1 });
    const second = await fetchEngineeringTaskRoutes(client, { keyword: 'TASK', page: 1 });
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('wraps network failures with NETWORK_ERROR code', async () => {
    const client: ApiClientLike = {
      get: vi.fn(async () => {
        throw new Error('socket hang up');
      }),
    };
    await expect(fetchEngineeringTaskRoutes(client, {})).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});
