import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  fetchQualityExemptionScope,
  QualityExemptionError,
  QualityExemptionErrorCode,
  QUALITY_EXEMPTION_ENDPOINT,
  formatDate,
  exemptionTypeLabel,
  statusLabel,
  type TypedHttpClient,
  type QualityExemptionPageResult,
} from './qualityExemption.js';

function makeClient(result: QualityExemptionPageResult): TypedHttpClient {
  return {
    get: vi.fn(async () => result),
  } as unknown as TypedHttpClient;
}

const sampleResult: QualityExemptionPageResult = {
  items: [
    {
      id: 'qe-1',
      materialCode: 'MAT-001',
      materialName: '螺丝',
      supplierCode: 'SUP-01',
      supplierName: '供应商甲',
      exemptionType: 'FULL',
      scopeDescription: '全部批次免检',
      effectiveFrom: '2024-01-01T00:00:00.000Z',
      effectiveTo: null,
      status: 'ACTIVE',
      approvedBy: '张三',
      updatedAt: '2024-01-02T00:00:00.000Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：补全默认值', () => {
    const q = validateQuery({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.status).toBe('');
    expect(q.keyword).toBe('');
  });

  it('参数非法：page 非正整数', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(QualityExemptionError);
    try {
      validateQuery({ page: -1 });
    } catch (e) {
      expect((e as QualityExemptionError).code).toBe(
        QualityExemptionErrorCode.INVALID_QUERY,
      );
    }
  });

  it('参数非法：pageSize 超上限', () => {
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(QualityExemptionError);
  });

  it('参数非法：status 非法值', () => {
    expect(() =>
      validateQuery({ status: 'BAD' as unknown as 'ACTIVE' }),
    ).toThrowError(QualityExemptionError);
  });
});

describe('fetchQualityExemptionScope', () => {
  it('正常路径：调用真 API 并返回数据', async () => {
    const client = makeClient(sampleResult);
    const result = await fetchQualityExemptionScope(client, { page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.materialCode).toBe('MAT-001');
    expect(client.get).toHaveBeenCalledWith(QUALITY_EXEMPTION_ENDPOINT, {
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：不发起请求', async () => {
    const client = makeClient(sampleResult);
    await expect(
      fetchQualityExemptionScope(client, { page: 0, pageSize: 20 }),
    ).rejects.toBeInstanceOf(QualityExemptionError);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const client = makeClient(sampleResult);
    const q = { keyword: 'MAT', status: 'ACTIVE' as const, page: 1, pageSize: 20 };
    const r1 = await fetchQualityExemptionScope(client, q);
    const r2 = await fetchQualityExemptionScope(client, q);
    expect(r1).toEqual(r2);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应格式非法：抛出 EMPTY_RESPONSE', async () => {
    const badClient: TypedHttpClient = {
      get: vi.fn(async () => ({}) as unknown as QualityExemptionPageResult),
    } as unknown as TypedHttpClient;
    await expect(
      fetchQualityExemptionScope(badClient, { page: 1, pageSize: 20 }),
    ).rejects.toMatchObject({ code: QualityExemptionErrorCode.EMPTY_RESPONSE });
  });
});

describe('展示辅助函数', () => {
  it('formatDate 处理空值与合法日期', () => {
    expect(formatDate(null)).toBe('长期有效');
    expect(formatDate('2024-03-05T00:00:00.000Z')).toMatch(/^2024-03-0[45]$/);
  });

  it('标签映射', () => {
    expect(exemptionTypeLabel('FULL')).toBe('全免检');
    expect(statusLabel('ACTIVE')).toBe('生效中');
  });
});
