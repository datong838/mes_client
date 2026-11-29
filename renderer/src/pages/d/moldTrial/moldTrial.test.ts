import { describe, it, expect, vi } from 'vitest';
import {
  fetchMoldTrialPage,
  validateQuery,
  MoldTrialValidationError,
  MOLD_TRIAL_ENDPOINT,
  type MoldTrialApiClient,
  type MoldTrialPage,
} from './moldTrial.js';

function makeClient(payload: MoldTrialPage): MoldTrialApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as MoldTrialApiClient;
}

const sample: MoldTrialPage = {
  items: [
    {
      id: '1',
      moldCode: 'M-001',
      moldName: '外壳模',
      trialNo: 'T-20240101-01',
      trialDate: '2024-01-01',
      operator: 'alice',
      machineNo: 'IM-01',
      result: 'PASS',
      remark: 'ok',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('moldTrial page', () => {
  it('normal path: fetch page with valid query', async () => {
    const client = makeClient(sample);
    const res = await fetchMoldTrialPage(client, { moldCode: 'M-001', result: 'PASS', page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(res.items[0]?.moldCode).toBe('M-001');
    expect(client.get).toHaveBeenCalledWith(MOLD_TRIAL_ENDPOINT, {
      page: 1,
      pageSize: 20,
      moldCode: 'M-001',
      result: 'PASS',
    });
  });

  it('invalid params: rejects bad page / pageSize / result', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrow(MoldTrialValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrow(MoldTrialValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 500 })).toThrow(MoldTrialValidationError);
    expect(() =>
      validateQuery({ page: 1, pageSize: 20, result: 'UNKNOWN' as unknown as 'PASS' }),
    ).toThrow(MoldTrialValidationError);
    expect(() => validateQuery({ page: 1, pageSize: 20, moldCode: 'x'.repeat(65) })).toThrow(
      MoldTrialValidationError,
    );
  });

  it('idempotent: repeated identical submissions produce identical requests', async () => {
    const client = makeClient(sample);
    const query = { moldCode: 'M-001', result: 'PASS' as const, page: 1, pageSize: 20 };
    const first = await fetchMoldTrialPage(client, query);
    const second = await fetchMoldTrialPage(client, query);
    expect(second).toEqual(first);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls.length).toBe(2);
    expect(calls[0]).toEqual(calls[1]);
  });

  it('rejects malformed response payload', async () => {
    const client: MoldTrialApiClient = {
      get: vi.fn(async () => ({}) as unknown as MoldTrialPage),
    } as unknown as MoldTrialApiClient;
    await expect(fetchMoldTrialPage(client, { page: 1, pageSize: 20 })).rejects.toBeInstanceOf(
      MoldTrialValidationError,
    );
  });
});
