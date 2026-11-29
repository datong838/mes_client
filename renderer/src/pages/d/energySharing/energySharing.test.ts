import { describe, it, expect, vi } from 'vitest';
import {
  validateCreateShare,
  IdempotentShareService,
  createEnergySharingApi,
  EnergySharingError,
  type EnergySharingApi,
  type CreateShareRequest,
  type CreateShareResponse,
  type EnergyShareListResponse,
  type HttpClient,
} from './energySharing.js';

function makeApi(overrides?: Partial<EnergySharingApi>): EnergySharingApi {
  const list: EnergyShareListResponse = {
    items: [
      {
        id: 's1',
        siteId: 'site-a',
        siteName: 'Site A',
        energyKwh: 100,
        status: 'available',
        updatedAt: '2024-01-01T00:00:00Z',
      },
    ],
    total: 1,
  };
  const created: CreateShareResponse = {
    shareId: 'share-1',
    requestId: 'req-1',
    status: 'shared',
    energyKwh: 10,
    createdAt: '2024-01-01T00:00:00Z',
  };
  return {
    listShares: vi.fn(async () => list),
    createShare: vi.fn(async () => created),
    ...overrides,
  } as unknown as EnergySharingApi;
}

const validReq: CreateShareRequest = {
  requestId: 'req-1',
  sourceId: 's1',
  targetSiteId: 'site-b',
  energyKwh: 10,
};

describe('validateCreateShare', () => {
  it('accepts a valid request', () => {
    const r = validateCreateShare(validReq);
    expect(r.ok).toBe(true);
    expect(r.error).toBeUndefined();
  });

  it('rejects invalid arguments with INVALID_ARGUMENT', () => {
    const r1 = validateCreateShare({ ...validReq, requestId: '' });
    expect(r1.ok).toBe(false);
    expect(r1.error?.code).toBe('INVALID_ARGUMENT');

    const r2 = validateCreateShare({ ...validReq, energyKwh: -1 });
    expect(r2.ok).toBe(false);
    expect(r2.error?.code).toBe('INVALID_ARGUMENT');

    const r3 = validateCreateShare({ ...validReq, targetSiteId: 's1' });
    expect(r3.ok).toBe(false);
    expect(r3.error?.code).toBe('INVALID_ARGUMENT');
  });

  it('rejects non-finite energyKwh', () => {
    const r = validateCreateShare({ ...validReq, energyKwh: Number.NaN });
    expect(r.ok).toBe(false);
    expect(r.error?.code).toBe('INVALID_ARGUMENT');
  });
});

describe('IdempotentShareService', () => {
  it('submits once and returns the created share', async () => {
    const api = makeApi();
    const svc = new IdempotentShareService(api);
    const res = await svc.submit(validReq);
    expect(res.shareId).toBe('share-1');
    expect(api.createShare).toHaveBeenCalledTimes(1);
  });

  it('deduplicates concurrent submissions with the same requestId', async () => {
    let resolveFn: ((v: CreateShareResponse) => void) | undefined;
    const pending = new Promise<CreateShareResponse>((resolve) => {
      resolveFn = resolve;
    });
    const createShare = vi.fn(() => pending);
    const api = makeApi({ createShare });
    const svc = new IdempotentShareService(api);

    const p1 = svc.submit(validReq);
    const p2 = svc.submit(validReq);
    expect(createShare).toHaveBeenCalledTimes(1);

    resolveFn?.({
      shareId: 'share-1',
      requestId: 'req-1',
      status: 'shared',
      energyKwh: 10,
      createdAt: '2024-01-01T00:00:00Z',
    });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.shareId).toBe('share-1');
    expect(r2.shareId).toBe('share-1');
  });

  it('returns cached result on repeated submission after completion', async () => {
    const api = makeApi();
    const svc = new IdempotentShareService(api);
    const r1 = await svc.submit(validReq);
    const r2 = await svc.submit(validReq);
    expect(r1).toEqual(r2);
    expect(api.createShare).toHaveBeenCalledTimes(1);
  });
});

describe('createEnergySharingApi', () => {
  it('maps list and create through the http client', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({
        items: [],
        total: 0,
      })),
      post: vi.fn(async () => ({
        shareId: 'share-9',
        requestId: 'req-9',
        status: 'shared',
        energyKwh: 5,
        createdAt: '2024-01-01T00:00:00Z',
      })),
    } as unknown as HttpClient;
    const api = createEnergySharingApi(http);
    const list = await api.listShares();
    expect(list.total).toBe(0);
    const created = await api.createShare({ ...validReq, requestId: 'req-9' });
    expect(created.shareId).toBe('share-9');
    expect(http.get).toHaveBeenCalledTimes(1);
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('throws UPSTREAM_ERROR on malformed list response', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({})),
      post: vi.fn(async () => ({})),
    } as unknown as HttpClient;
    const api = createEnergySharingApi(http);
    await expect(api.listShares()).rejects.toBeInstanceOf(EnergySharingError);
  });

  it('throws UPSTREAM_ERROR on malformed create response', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({ items: [], total: 0 })),
      post: vi.fn(async () => ({})),
    } as unknown as HttpClient;
    const api = createEnergySharingApi(http);
    await expect(api.createShare(validReq)).rejects.toMatchObject({
      code: 'UPSTREAM_ERROR',
    });
  });
});
