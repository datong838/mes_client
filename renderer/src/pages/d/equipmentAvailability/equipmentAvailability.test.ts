import { describe, it, expect, vi } from 'vitest';
import {
  EQUIPMENT_AVAILABILITY_ENDPOINT,
  ERROR_CODES,
  EquipmentAvailabilityError,
  validateQuery,
  buildRequestKey,
  createAvailabilityService,
  type ApiClientLike,
  type EquipmentAvailabilityItem,
  type EquipmentAvailabilityPage,
  type EquipmentAvailabilityQuery,
} from './equipmentAvailability.js';

function makeItem(overrides: Partial<EquipmentAvailabilityItem> = {}): EquipmentAvailabilityItem {
  return {
    equipmentId: 'EQ-001',
    equipmentName: '贴片机',
    lineCode: 'L1',
    status: 'RUNNING',
    availabilityRate: 0.95,
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makePage(overrides: Partial<EquipmentAvailabilityPage> = {}): EquipmentAvailabilityPage {
  return {
    items: [makeItem()],
    total: 1,
    page: 1,
    pageSize: 20,
    ...overrides,
  };
}

function makeClient(page: EquipmentAvailabilityPage): ApiClientLike {
  return {
    get: vi.fn(async <T,>(_path: string, _params?: Record<string, unknown>): Promise<T> => {
      return page as unknown as T;
    }),
  } as unknown as ApiClientLike;}

describe('validateQuery', () => {
  it('accepts a valid query and normalizes optional fields', () => {
    const result = validateQuery({ page: 2, pageSize: 10, lineCode: ' L1 ', status: 'FAULT' });
    expect(result).toEqual({ page: 2, pageSize: 10, lineCode: 'L1', status: 'FAULT' });
  });

  it('rejects invalid page and pageSize', () => {
    expect(() => validateQuery({ page: 0, pageSize: 10 })).toThrow(EquipmentAvailabilityError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrow(EquipmentAvailabilityError);
    expect(() => validateQuery({ page: 1, pageSize: 999 })).toThrow(EquipmentAvailabilityError);
  });

  it('rejects invalid status and non-object input', () => {
    expect(() => validateQuery({ page: 1, pageSize: 10, status: 'BROKEN' })).toThrow(
      EquipmentAvailabilityError,
    );
    expect(() => validateQuery(null)).toThrow(EquipmentAvailabilityError);
  });
});

describe('buildRequestKey', () => {
  it('produces a stable key for identical queries', () => {
    const a: EquipmentAvailabilityQuery = { page: 1, pageSize: 20, lineCode: 'L1', status: 'IDLE' };
    const b: EquipmentAvailabilityQuery = { page: 1, pageSize: 20, lineCode: 'L1', status: 'IDLE' };
    expect(buildRequestKey(a)).toBe(buildRequestKey(b));
  });

  it('differs when filters differ', () => {
    const a: EquipmentAvailabilityQuery = { page: 1, pageSize: 20 };
    const b: EquipmentAvailabilityQuery = { page: 1, pageSize: 20, status: 'RUNNING' };
    expect(buildRequestKey(a)).not.toBe(buildRequestKey(b));
  });

  it('handles empty optional fields', () => {
    expect(buildRequestKey({ page: 3, pageSize: 5 })).toBe('||3|5');
  });
});

describe('createAvailabilityService', () => {
  it('fetches and parses a valid page', async () => {
    const page = makePage();
    const client = makeClient(page);
    const service = createAvailabilityService(client);
    const result = await service.fetchAvailability({ page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.equipmentId).toBe('EQ-001');
    expect(client.get).toHaveBeenCalledWith(EQUIPMENT_AVAILABILITY_ENDPOINT, { page: 1, pageSize: 20 });
  });

  it('rejects invalid query before calling the client', async () => {
    const client = makeClient(makePage());
    const service = createAvailabilityService(client);
    await expect(
      service.fetchAvailability({ page: 0, pageSize: 20 } as EquipmentAvailabilityQuery),
    ).rejects.toBeInstanceOf(EquipmentAvailabilityError);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated identical requests', async () => {
    const page = makePage();
    const client = makeClient(page);
    const service = createAvailabilityService(client);
    const query: EquipmentAvailabilityQuery = { page: 1, pageSize: 20, lineCode: 'L1' };
    const first = await service.fetchAvailability(query);
    const second = await service.fetchAvailability(query);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('wraps client failures into FETCH_FAILED', async () => {
    const client: ApiClientLike = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    const service = createAvailabilityService(client);
    await expect(service.fetchAvailability({ page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: ERROR_CODES.FETCH_FAILED,
    });
  });

  it('rejects malformed responses', async () => {
    const client = {
      get: vi.fn(async <T,>(): Promise<T> => ({ items: 'nope' } as unknown as T)),
    } as unknown as ApiClientLike;
    const service = createAvailabilityService(client);
    await expect(service.fetchAvailability({ page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_RESPONSE,
    });
  });
});
