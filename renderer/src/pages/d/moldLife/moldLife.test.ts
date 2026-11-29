import { describe, expect, it, vi } from 'vitest';
import {
  MOLD_LIFE_ENDPOINT,
  createHttpMoldLifeApi,
  parseMoldLifeResponse,
  statusLabel,
  usageRatio,
  type MoldLifeRecord,
} from './moldLife.js';

function makeRecord(overrides: Partial<MoldLifeRecord> = {}): MoldLifeRecord {
  return {
    id: 'm1',
    moldCode: 'MD-001',
    moldName: '外壳注塑模',
    usageCount: 120,
    maxUsageCount: 500,
    lastMaintainedAt: '2024-05-01T00:00:00.000Z',
    status: 'active',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('moldLife api client', () => {
  it('正常路径：请求真 API 端点并解析记录', async () => {
    const record = makeRecord();
    const fetchMock = vi.fn(async () => jsonResponse({ data: [record] }));
    const api = createHttpMoldLifeApi(fetchMock as unknown as typeof fetch);

    const records = await api.listMoldLife();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(MOLD_LIFE_ENDPOINT, expect.objectContaining({ method: 'GET' }));
    expect(records).toEqual([record]);
  });

  it('参数非法：响应结构不合法时抛出错误', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: [{ id: 'x' }] }));
    const api = createHttpMoldLifeApi(fetchMock as unknown as typeof fetch);

    await expect(api.listMoldLife()).rejects.toThrow(/invalid mold life record/);
    expect(() => parseMoldLifeResponse({ foo: 'bar' })).toThrow(/expected array/);
  });

  it('重复提交（幂等）：多次调用返回一致结果且不产生副作用', async () => {
    const record = makeRecord();
    const fetchMock = vi.fn(async () => jsonResponse([record]));
    const api = createHttpMoldLifeApi(fetchMock as unknown as typeof fetch);

    const first = await api.listMoldLife();
    const second = await api.listMoldLife();

    expect(first).toEqual(second);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('HTTP 非 2xx 时抛出错误', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ message: 'boom' }, 500));
    const api = createHttpMoldLifeApi(fetchMock as unknown as typeof fetch);

    await expect(api.listMoldLife()).rejects.toThrow(/500/);
  });
});

describe('moldLife helpers', () => {
  it('usageRatio 正常计算并做上下界裁剪', () => {
    expect(usageRatio(makeRecord({ usageCount: 250, maxUsageCount: 500 }))).toBeCloseTo(0.5);
    expect(usageRatio(makeRecord({ usageCount: 900, maxUsageCount: 500 }))).toBe(1);
    expect(usageRatio(makeRecord({ usageCount: 10, maxUsageCount: 0 }))).toBe(0);
  });

  it('statusLabel 覆盖所有状态', () => {
    expect(statusLabel('active')).toBe('使用中');
    expect(statusLabel('maintenance')).toBe('维护中');
    expect(statusLabel('retired')).toBe('已报废');
  });

  it('parseMoldLifeResponse 支持裸数组与 data 包裹', () => {
    const record = makeRecord();
    expect(parseMoldLifeResponse([record])).toEqual([record]);
    expect(parseMoldLifeResponse({ data: [record] })).toEqual([record]);
  });
});
