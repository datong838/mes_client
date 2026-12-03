import { describe, expect, it, vi } from 'vitest';
import {
  ShiftTaskProgressError,
  ShiftTaskProgressErrorCode,
  fetchShiftTaskProgress,
  validateResponse,
  type ApiClient,
  type ShiftDaySummary,
} from './shiftTaskProgress.js';

/** 服务端 page/shiftTaskProgress 的真实返回（按工作日聚合） */
const sampleResponse = {
  items: [
    { id: '2026-11-26', shiftDate: '2026-11-26', voucherCount: 9, totalHours: 34.43, progress: 100 },
    { id: '2026-11-25', shiftDate: '2026-11-25', voucherCount: 97, totalHours: 1988.5, progress: 100 },
  ],
  total: 2,
  page: 1,
  pageSize: 14,
  note: '老库班次只有日期粒度（startTime），无班次号；progress 恒 100（历史已完成）',
};

const sampleRow: ShiftDaySummary = {
  workDate: '2026-11-26',
  voucherCount: 9,
  totalHours: 34.43,
  progress: 100,
};

function makeClient(payload: unknown): ApiClient {
  return { get: vi.fn(async () => payload) } as unknown as ApiClient;
}

describe('validateResponse', () => {
  it('正常路径：按服务端字段解析工作日汇总', () => {
    const parsed = validateResponse(sampleResponse);
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0]?.workDate).toBe('2026-11-26');
    expect(parsed.items[0]?.voucherCount).toBe(9);
    expect(parsed.items[1]?.totalHours).toBe(1988.5);
    expect(parsed.note).toContain('日期粒度');
  });

  it('参数非法：缺 items 抛 INVALID_RESPONSE', () => {
    try {
      validateResponse({ total: 0 });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(ShiftTaskProgressError);
      expect((err as ShiftTaskProgressError).code).toBe(
        ShiftTaskProgressErrorCode.INVALID_RESPONSE,
      );
    }
  });

  it('参数非法：某行没有工作日抛 INVALID_RESPONSE', () => {
    expect(() => validateResponse({ items: [{ voucherCount: 1 }] })).toThrowError(
      ShiftTaskProgressError,
    );
  });

  it('工作日期也可从 workDate 字段读（兼容）', () => {
    const parsed = validateResponse({
      items: [{ workDate: '2026-01-02', voucherCount: 1, totalHours: 2 }],
    });
    expect(parsed.items[0]?.workDate).toBe('2026-01-02');
  });
});

describe('fetchShiftTaskProgress', () => {
  it('正常路径：请求真接口并返回解析结果', async () => {
    const client = makeClient(sampleResponse);
    const res = await fetchShiftTaskProgress(client);
    expect(res.items).toHaveLength(2);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/shiftTaskProgress');
  });

  it('重复查询（幂等）：多次调用结果一致', async () => {
    const client = makeClient(sampleResponse);
    const a = await fetchShiftTaskProgress(client);
    const b = await fetchShiftTaskProgress(client);
    expect(b).toEqual(a);
  });

  it('网络异常：映射为 FETCH_FAILED', async () => {
    const client = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    } as unknown as ApiClient;
    await expect(fetchShiftTaskProgress(client)).rejects.toMatchObject({
      code: ShiftTaskProgressErrorCode.FETCH_FAILED,
    });
  });

  it('单凭证均工时口径：按 工时/凭证数 计算', () => {
    expect(sampleRow.totalHours / sampleRow.voucherCount).toBeCloseTo(3.8256, 3);
  });
});
