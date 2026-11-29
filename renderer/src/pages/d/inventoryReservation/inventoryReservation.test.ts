import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createReservationService,
  validateCreateInput,
  type CreateReservationInput,
  type HttpClientLike,
  type InventoryReservationItem,
  type ReservationListResponse,
} from './inventoryReservation.js';

function makeItem(overrides: Partial<InventoryReservationItem> = {}): InventoryReservationItem {
  return {
    id: 'r-1',
    sku: 'SKU-001',
    name: '螺丝刀',
    quantity: 2,
    unit: '把',
    status: 'PENDING',
    applicant: 'alice',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeItem()),
    ...overrides,
  } as unknown as HttpClientLike;
}

const validInput: CreateReservationInput = {
  sku: 'SKU-001',
  name: '螺丝刀',
  quantity: 2,
  unit: '把',
  applicant: 'alice',
};

describe('validateCreateInput', () => {
  it('accepts a valid input', () => {
    const result = validateCreateInput(validInput);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('rejects invalid quantity and empty fields', () => {
    const result = validateCreateInput({ ...validInput, quantity: 0, sku: '  ' });
    expect(result.ok).toBe(false);
    expect(result.errors.quantity).toBeDefined();
    expect(result.errors.sku).toBeDefined();
  });
});

describe('createReservationService.list', () => {
  it('returns list from http client with normalized params', async () => {
    const response: ReservationListResponse = {
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as ReservationListResponse;
    const get = vi.fn(async () => response);
    const service = createReservationService(makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]));
    const result = await service.list({ keyword: 'SKU', status: 'ALL', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(get).toHaveBeenCalledTimes(1);
    const [path, params] = get.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe('/api/inventory/reservations');
    expect(params.status).toBeUndefined();
    expect(params.keyword).toBe('SKU');
  });

  it('rejects invalid page params with error code', async () => {
    const service = createReservationService(makeHttp());
    await expect(service.list({ page: 0, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_PAGE',
    });
    await expect(service.list({ page: 1, pageSize: 0 })).rejects.toMatchObject({
      code: 'INVALID_PAGE_SIZE',
    });
  });

  it('is idempotent for repeated identical queries', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }));
    const service = createReservationService(makeHttp({ get } as unknown as Parameters<typeof makeHttp>[0]));
    const q = { page: 1, pageSize: 20 } as const;
    const a = await service.list(q);
    const b = await service.list(q);
    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('createReservationService.create', () => {
  it('posts trimmed payload and returns created item', async () => {
    const post = vi.fn(async () => makeItem({ id: 'r-2' }));
    const service = createReservationService(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));
    const created = await service.create({ ...validInput, sku: ' SKU-001 ', applicant: ' alice ' });
    expect(created.id).toBe('r-2');
    expect(post).toHaveBeenCalledTimes(1);
    const [path, body] = post.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(path).toBe('/api/inventory/reservations');
    expect(body.sku).toBe('SKU-001');
    expect(body.applicant).toBe('alice');
  });

  it('throws INVALID_INPUT for invalid payload without calling http', async () => {
    const post = vi.fn(async () => makeItem());
    const service = createReservationService(makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]));
    await expect(service.create({ ...validInput, quantity: -1 })).rejects.toBeInstanceOf(ApiError);
    await expect(service.create({ ...validInput, quantity: -1 })).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
    expect(post).not.toHaveBeenCalled();
  });

  it('propagates duplicate submission error from server', async () => {
    const post = vi.fn(async () => {
      throw new ApiError('DUPLICATE_RESERVATION', '重复提交');
    });
    const service = createReservationService(makeHttp({ post }));
    await expect(service.create(validInput)).rejects.toMatchObject({
      code: 'DUPLICATE_RESERVATION',
    });
    expect(post).toHaveBeenCalledTimes(1);
  });
});
