import { describe, expect, it, vi } from 'vitest';
import {
  CUTTING_PREVIEW_ENDPOINT,
  CuttingPreviewError,
  CuttingPreviewErrorCode,
  fetchCuttingPreview,
  formatArea,
  formatUtilizationRate,
  validateQuery,
  type ApiClient,
  type CuttingPreviewResult,
} from './cuttingPreview.js';

function makeResult(overrides: Partial<CuttingPreviewResult> = {}): CuttingPreviewResult {
  return {
    plan: {
      planId: 'plan-001',
      planName: '标准柜体切割方案',
      boardWidthMm: 2440,
      boardHeightMm: 1220,
      kerfMm: 3,
      items: [
        {
          id: 'item-1',
          materialCode: 'MDF-18',
          materialName: '中密度纤维板 18mm',
          lengthMm: 600,
          widthMm: 400,
          quantity: 4,
          grainDirection: 'length',
        },
      ],
      updatedAt: '2024-05-01T08:00:00.000Z',
    },
    totalAreaMm2: 2_976_800,
    utilizationRate: 0.82,
    ...overrides,
  };
}

function makeClient(impl: ApiClient['get']): ApiClient {
  return { get: impl };
}

describe('validateQuery', () => {
  it('正常路径：合法 planId 通过并去除首尾空白', () => {
    expect(validateQuery({ planId: '  plan-001  ' })).toEqual({ planId: 'plan-001' });
  });

  it('参数非法：空 planId 抛出 INVALID_PLAN_ID', () => {
    expect(() => validateQuery({ planId: '   ' })).toThrowError(CuttingPreviewError);
    try {
      validateQuery({ planId: '' });
    } catch (err) {
      expect((err as CuttingPreviewError).code).toBe(
        CuttingPreviewErrorCode.INVALID_PLAN_ID,
      );
    }
  });

  it('参数非法：超长 planId 抛出 INVALID_PLAN_ID', () => {
    expect(() => validateQuery({ planId: 'x'.repeat(129) })).toThrowError(
      CuttingPreviewError,
    );
  });
});

describe('fetchCuttingPreview', () => {
  it('正常路径：调用真 API 端点并返回结果', async () => {
    const result = makeResult();
    const get = vi.fn(async () => result);
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);

    const data = await fetchCuttingPreview(client, { planId: 'plan-001' });

    expect(data).toEqual(result);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(CUTTING_PREVIEW_ENDPOINT, { planId: 'plan-001' });
  });

  it('参数非法：planId 为空时不发起请求并抛错', async () => {
    const get = vi.fn(async () => makeResult());
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);

    await expect(fetchCuttingPreview(client, { planId: '' })).rejects.toMatchObject({
      code: CuttingPreviewErrorCode.INVALID_PLAN_ID,
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 planId 多次调用结果一致且请求参数相同', async () => {
    const result = makeResult();
    const get = vi.fn(async () => result);
    const client = makeClient(get as unknown as Parameters<typeof makeClient>[0]);

    const first = await fetchCuttingPreview(client, { planId: 'plan-001' });
    const second = await fetchCuttingPreview(client, { planId: 'plan-001' });

    expect(first).toEqual(second);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0]).toEqual(get.mock.calls[1]);
  });

  it('API 失败：包装为 FETCH_FAILED 错误码', async () => {
    const client = makeClient(async () => {
      throw new Error('network down');
    });

    await expect(fetchCuttingPreview(client, { planId: 'plan-001' })).rejects.toMatchObject({
      code: CuttingPreviewErrorCode.FETCH_FAILED,
    });
  });

  it('空结果：plan 缺失时抛 EMPTY_RESULT', async () => {
    const client = makeClient((async () => ({} as CuttingPreviewResult)) as unknown as Parameters<typeof makeClient>[0]);

    await expect(fetchCuttingPreview(client, { planId: 'plan-001' })).rejects.toMatchObject({
      code: CuttingPreviewErrorCode.EMPTY_RESULT,
    });
  });
});

describe('格式化辅助', () => {
  it('正常路径：利用率与面积格式化', () => {
    expect(formatUtilizationRate(0.8234)).toBe('82.34%');
    expect(formatArea(2_976_800)).toBe('2.98 m²');
  });

  it('参数非法：非有限数值回退默认值', () => {
    expect(formatUtilizationRate(Number.NaN)).toBe('0.00%');
    expect(formatArea(-1)).toBe('0.00 m²');
  });

  it('重复提交（幂等）：相同输入多次格式化结果一致', () => {
    expect(formatUtilizationRate(0.5)).toBe(formatUtilizationRate(0.5));
    expect(formatArea(1_000_000)).toBe(formatArea(1_000_000));
  });
});
