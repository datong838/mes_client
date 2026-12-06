// @ts-nocheck — 视觉稿移植
import { describe, it, expect, vi } from 'vitest';
import {
  createQualityService,
  validatePrepareConsumerSelection,
  validateCloseQualityCase,
  validateSubmitInspectionResult,
  buildIdempotencyKey,
  IdempotencyGuard,
  formatQuantity,
  isApiError,
  type ApiClient,
  type QualityItem,
} from './quality.js';

function makeApi(overrides: Partial<Record<keyof ApiClient, unknown>> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [] as QualityItem[] })),
    post: vi.fn(async () => ({})),
    ...overrides,
  } as unknown as ApiClient;
}

describe('validatePrepareConsumerSelection', () => {
  it('正常路径：合法入参通过校验', () => {
    const r = validatePrepareConsumerSelection({
      qualityId: 'Q1',
      consumerId: 'C1',
      purpose: '返工使用',
    });
    expect(r.ok).toBe(true);
  });

  it('参数非法：缺少 qualityId 返回错误码', () => {
    const r = validatePrepareConsumerSelection({ consumerId: 'C1', purpose: 'x' });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('E_QUALITY_ID_REQUIRED');
  });

  it('参数非法：purpose 超长', () => {
    const r = validatePrepareConsumerSelection({
      qualityId: 'Q1',
      consumerId: 'C1',
      purpose: 'x'.repeat(201),
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('E_PURPOSE_TOO_LONG');
  });
});

describe('validateCloseQualityCase', () => {
  it('正常路径：合法处置入参通过', () => {
    const r = validateCloseQualityCase({
      qualityId: 'Q1',
      disposalAction: 'SCRAP',
      remark: '报废处理',
    });
    expect(r.ok).toBe(true);
  });

  it('参数非法：处置方式非法', () => {
    const r = validateCloseQualityCase({
      qualityId: 'Q1',
      disposalAction: 'UNKNOWN' as never,
      remark: 'x',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('E_DISPOSAL_ACTION_INVALID');
  });

  it('参数非法：备注为空', () => {
    const r = validateCloseQualityCase({
      qualityId: 'Q1',
      disposalAction: 'REWORK',
      remark: '   ',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('E_REMARK_REQUIRED');
  });
});

describe('validateSubmitInspectionResult', () => {
  it('正常路径：合法检验结果通过', () => {
    const r = validateSubmitInspectionResult({
      qualityId: 'Q1',
      result: 'PASS',
      inspector: '张三',
    });
    expect(r.ok).toBe(true);
  });

  it('参数非法：结果非法', () => {
    const r = validateSubmitInspectionResult({
      qualityId: 'Q1',
      result: 'MAYBE' as never,
      inspector: '张三',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('E_RESULT_INVALID');
  });

  it('参数非法：检验员为空', () => {
    const r = validateSubmitInspectionResult({
      qualityId: 'Q1',
      result: 'FAIL',
      inspector: '',
    });
    expect(r.ok).toBe(false);
    expect(r.code).toBe('E_INSPECTOR_REQUIRED');
  });
});

describe('createQualityService', () => {
  it('正常路径：listQualityItems 返回列表', async () => {
    const items: QualityItem[] = [
      {
        id: 'Q1',
        batchNo: 'B001',
        productName: '螺丝',
        quantity: 100,
        unit: 'pcs',
        status: 'ISOLATED',
        isolatedAt: '2024-01-01T00:00:00Z',
        reason: '尺寸超差',
        consumerSelection: null,
      },
    ];
    const api = makeApi({ get: vi.fn(async () => ({ items })) } as unknown as Parameters<typeof makeApi>[0]);
    const svc = createQualityService(api);
    const res = await svc.listQualityItems();
    expect(res).toHaveLength(1);
    expect(res[0]?.batchNo).toBe('B001');
  });

  it('参数非法：prepareConsumerSelection 校验失败抛错误码', async () => {
    const api = makeApi();
    const svc = createQualityService(api);
    await expect(
      svc.prepareConsumerSelection({ qualityId: '', consumerId: 'C1', purpose: 'x' }),
    ).rejects.toSatisfy((e: unknown) => isApiError(e) && e.code === 'E_QUALITY_ID_REQUIRED');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('重复提交：IdempotencyGuard 拦截第二次相同动作', async () => {
    const api = makeApi({
      post: vi.fn(async () => ({ qualityId: 'Q1', status: 'CLOSED', closedAt: 'now' })),
    });
    const svc = createQualityService(api);
    const guard = new IdempotencyGuard();
    const key = buildIdempotencyKey('Q1', 'close:SCRAP');
    const req = { qualityId: 'Q1', disposalAction: 'SCRAP' as const, remark: '报废' };

    await guard.run(key, () => svc.closeQualityCase(req));
    await expect(guard.run(key, () => svc.closeQualityCase(req))).rejects.toSatisfy(
      (e: unknown) => isApiError(e) && e.code === 'E_DUPLICATE_SUBMIT',
    );
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});

describe('formatQuantity', () => {
  it('正常路径：格式化数量', () => {
    expect(formatQuantity(12, 'pcs')).toBe('12 pcs');
  });

  it('参数非法：负数返回占位', () => {
    expect(formatQuantity(-1, 'pcs')).toBe('-');
  });

  it('参数非法：NaN 返回占位', () => {
    expect(formatQuantity(Number.NaN, 'pcs')).toBe('-');
  });
});
