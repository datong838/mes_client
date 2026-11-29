import { describe, expect, it, vi } from 'vitest';
import {
  createHttpEnergyAllocationPreviewClient,
  validatePreviewQuery,
  type EnergyAllocationPreviewClient,
  type EnergyAllocationPreviewResponse,
} from './energyAllocationPreview.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('validatePreviewQuery', () => {
  it('accepts a valid site and period', () => {
    const result = validatePreviewQuery(' site-001 ', '2024-01');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.query).toEqual({ siteId: 'site-001', period: '2024-01' });
    }
  });

  it('rejects an empty site id', () => {
    const result = validatePreviewQuery('   ', '2024-01');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_PARAMS');
    }
  });

  it('rejects a malformed period', () => {
    const result = validatePreviewQuery('site-001', '2024/01');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_PARAMS');
    }
  });
});

describe('createHttpEnergyAllocationPreviewClient', () => {
  it('fetches and parses a real API response', async () => {
    const payload: EnergyAllocationPreviewResponse = {
      totalKwh: 100,
      items: [
        { id: 'a', name: 'Line A', allocatedKwh: 60, ratio: 0.6 },
        { id: 'b', name: 'Line B', allocatedKwh: 40, ratio: 0.4 },
      ],
    };
    const fetchImpl = vi.fn(async () => jsonResponse(payload));
    const client = createHttpEnergyAllocationPreviewClient(
      '/api/energy/allocate-approved/preview',
      fetchImpl as unknown as typeof fetch,
    );
    const result = await client.fetchPreview({ siteId: 'site-001', period: '2024-01' });
    expect(result).toEqual(payload);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const calledUrl = (fetchImpl.mock.calls[0] as unknown[])[0] as string;
    expect(calledUrl).toContain('siteId=site-001');
    expect(calledUrl).toContain('period=2024-01');
  });

  it('surfaces a server error for non-2xx responses', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: 'boom' }, 500));
    const client = createHttpEnergyAllocationPreviewClient(
      '/api/energy/allocate-approved/preview',
      fetchImpl as unknown as typeof fetch,
    );
    await expect(
      client.fetchPreview({ siteId: 'site-001', period: '2024-01' }),
    ).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });

  it('is idempotent for repeated identical submissions', async () => {
    const payload: EnergyAllocationPreviewResponse = {
      totalKwh: 10,
      items: [{ id: 'a', name: 'Line A', allocatedKwh: 10, ratio: 1 }],
    };
    const fetchImpl = vi.fn(async () => jsonResponse(payload));
    const client = createHttpEnergyAllocationPreviewClient(
      '/api/energy/allocate-approved/preview',
      fetchImpl as unknown as typeof fetch,
    );
    const query = { siteId: 'site-001', period: '2024-01' } as const;
    const first = await client.fetchPreview(query);
    const second = await client.fetchPreview(query);
    expect(first).toEqual(second);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});

describe('EnergyAllocationPreviewClient contract', () => {
  it('can be implemented by a typed client and returns items', async () => {
    const stub: EnergyAllocationPreviewClient = {
      async fetchPreview() {
        return {
          totalKwh: 5,
          items: [{ id: 'x', name: 'X', allocatedKwh: 5, ratio: 1 }],
        };
      },
    };
    const result = await stub.fetchPreview({ siteId: 's', period: '2024-02' });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.id).toBe('x');
  });
});
