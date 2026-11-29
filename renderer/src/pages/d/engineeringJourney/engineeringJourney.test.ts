import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createEngineeringJourneyClient,
  parseJourneyResponse,
  type FetchLike,
} from './engineeringJourney.js';

function jsonResponse(body: unknown, status = 200): Awaited<ReturnType<FetchLike>> {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Awaited<ReturnType<FetchLike>>;
}

const validPayload = {
  journeyId: 'J-1001',
  customerRequirement: '客户要求交付 10 台定制设备',
  productionReady: false,
  stages: [
    {
      id: 'requirement',
      title: '需求确认',
      description: '与客户确认技术规格',
      status: 'done',
      owner: 'alice',
      updatedAt: '2024-05-01T08:00:00Z',
    },
    {
      id: 'bom',
      title: 'BOM 修订',
      description: '生成并冻结 BOM 版本',
      status: 'active',
      owner: 'bob',
      updatedAt: '2024-05-02T09:30:00Z',
    },
  ],
};

describe('engineeringJourney client', () => {
  it('loads and parses a valid journey from the real API endpoint', async () => {
    const fetchImpl = vi.fn<Parameters<FetchLike>, ReturnType<FetchLike>>(async () => jsonResponse(validPayload));
    const client = createEngineeringJourneyClient({ baseUrl: 'https://mes.example.com/', fetchImpl } as unknown as Parameters<typeof createEngineeringJourneyClient>[0]);

    const result = await client.getJourney('J-1001');

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://mes.example.com/api/tnet/page/engineeringJourney?journeyId=J-1001');
    expect(init?.method).toBe('GET');
    expect(result.journeyId).toBe('J-1001');
    expect(result.stages).toHaveLength(2);
    expect(result.stages[1].status).toBe('active');
    expect(result.productionReady).toBe(false);
  });

  it('rejects invalid arguments before hitting the network', async () => {
    const fetchImpl = vi.fn<Parameters<FetchLike>, ReturnType<FetchLike>>(async () => jsonResponse(validPayload));
    const client = createEngineeringJourneyClient({ baseUrl: 'https://mes.example.com', fetchImpl } as unknown as Parameters<typeof createEngineeringJourneyClient>[0]);

    await expect(client.getJourney('')).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    expect(fetchImpl).not.toHaveBeenCalled();

    expect(() => createEngineeringJourneyClient({ baseUrl: '   ' })).toThrowError(ApiError);
  });

  it('is idempotent: repeated submissions return the same parsed result', async () => {
    const fetchImpl = vi.fn<Parameters<FetchLike>, ReturnType<FetchLike>>(async () => jsonResponse(validPayload));
    const client = createEngineeringJourneyClient({ baseUrl: 'https://mes.example.com', fetchImpl } as unknown as Parameters<typeof createEngineeringJourneyClient>[0]);

    const first = await client.getJourney('J-1001');
    const second = await client.getJourney('J-1001');

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(second).toEqual(first);
  });

  it('surfaces HTTP errors with status code', async () => {
    const fetchImpl = vi.fn<Parameters<FetchLike>, ReturnType<FetchLike>>(async () => jsonResponse({ message: 'boom' }, 500));
    const client = createEngineeringJourneyClient({ baseUrl: 'https://mes.example.com', fetchImpl } as unknown as Parameters<typeof createEngineeringJourneyClient>[0]);

    await expect(client.getJourney('J-1001')).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 500,
    });
  });

  it('rejects malformed payloads', () => {
    expect(() => parseJourneyResponse({ journeyId: 'J-1' })).toThrowError(ApiError);
    expect(() =>
      parseJourneyResponse({
        ...validPayload,
        stages: [{ ...validPayload.stages[0], status: 'unknown' }],
      }),
    ).toThrowError(ApiError);
  });
});
