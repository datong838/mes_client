import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchEnergyJourney,
  formatKwh,
  formatTime,
  ApiError,
  type HttpClient,
  type EnergyJourneyResponse,
} from './energyJourney.js';

function makeClient(payload: EnergyJourneyResponse): HttpClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClient;
}

const okPayload: EnergyJourneyResponse = {
  code: 0,
  message: 'ok',
  data: {
    journeyId: 'J-001',
    siteId: 'SITE-001',
    nodes: [
      {
        id: 'n1',
        stage: 'allocateApproved',
        title: '分配审批通过',
        occurredAt: '2024-05-01T08:00:00Z',
        amountKwh: 120.5,
        status: 'done',
      },
      {
        id: 'n2',
        stage: 'dispatch',
        title: '调度下发',
        occurredAt: '2024-05-01T09:00:00Z',
        amountKwh: 120.5,
        status: 'running',
      },
    ],
  },
};

describe('validateQuery', () => {
  it('正常路径：合法查询通过校验', () => {
    const r = validateQuery({ siteId: 'SITE-001', from: '2024-01-01T00:00:00Z', to: '2024-12-31T00:00:00Z' });
    expect(r.ok).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it('参数非法：siteId 缺失/格式错误、时间非法、区间倒置', () => {
    expect(validateQuery({}).ok).toBe(false);
    expect(validateQuery({ siteId: '!' }).errors[0]).toContain('E_INVALID_SITE_ID');
    expect(validateQuery({ siteId: 'SITE-001', from: 'not-a-date' }).errors[0]).toContain('E_INVALID_FROM');
    expect(validateQuery({ siteId: 'SITE-001', to: 'bad' }).errors[0]).toContain('E_INVALID_TO');
    const range = validateQuery({
      siteId: 'SITE-001',
      from: '2024-12-31T00:00:00Z',
      to: '2024-01-01T00:00:00Z',
    });
    expect(range.ok).toBe(false);
    expect(range.errors.join(';')).toContain('E_INVALID_RANGE');
  });

  it('重复提交（幂等）：相同查询多次校验结果一致', () => {
    const q = { siteId: 'SITE-001', from: '2024-01-01T00:00:00Z' };
    const a = validateQuery(q);
    const b = validateQuery(q);
    expect(a).toEqual(b);
  });
});

describe('fetchEnergyJourney', () => {
  it('正常路径：返回真实 API 数据', async () => {
    const client = makeClient(okPayload);
    const data = await fetchEnergyJourney(client, { siteId: 'SITE-001' });
    expect(data.journeyId).toBe('J-001');
    expect(data.nodes).toHaveLength(2);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不发起请求并抛 400', async () => {
    const client = makeClient(okPayload);
    await expect(fetchEnergyJourney(client, { siteId: '' })).rejects.toBeInstanceOf(ApiError);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const client = makeClient(okPayload);
    const q = { siteId: 'SITE-001' };
    const r1 = await fetchEnergyJourney(client, q);
    const r2 = await fetchEnergyJourney(client, q);
    expect(r1).toEqual(r2);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('API 返回非 0 code 时抛错', async () => {
    const client = makeClient({ code: 5001, message: 'E_DB', data: { journeyId: '', siteId: '', nodes: [] } });
    await expect(fetchEnergyJourney(client, { siteId: 'SITE-001' })).rejects.toMatchObject({ code: 5001 });
  });
});

describe('格式化辅助', () => {
  it('formatKwh 正常与非法输入', () => {
    expect(formatKwh(120.5)).toBe('120.50 kWh');
    expect(formatKwh(Number.NaN)).toBe('-');
  });

  it('formatTime 正常与非法输入', () => {
    expect(formatTime('2024-05-01T08:00:00Z')).toBe('2024-05-01 08:00:00');
    expect(formatTime('bad')).toBe('bad');
  });
});
