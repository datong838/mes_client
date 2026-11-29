import { describe, expect, it, vi } from 'vitest';
import {
  MobileInspectionDraftError,
  MobileInspectionDraftErrorCode,
  SubmitIdempotencyGuard,
  createMobileInspectionDraftService,
  validateDraftId,
  validateMeasurements,
  type ApiClient,
  type ApiResponse,
  type MeasurementItem,
  type PrepareConsumerSelectionResult,
  type SubmitInspectionResultResult,
} from './mobileInspectionDraft.js';

const items: MeasurementItem[] = [
  { itemId: 'i1', itemName: '长度', unit: 'mm', standardValue: '10' },
  { itemId: 'i2', itemName: '重量', unit: 'g', standardValue: null },
];

const draft: PrepareConsumerSelectionResult = {
  draftId: 'draft-001',
  inspectionNo: 'INS-20240101-0001',
  sampleName: '样品A',
  sampleCode: 'S-001',
  consumerName: '张三',
  consumerPhone: '13800000000',
  items,
} as unknown as PrepareConsumerSelectionResult;

function createFakeApi(overrides?: Partial<Record<keyof ApiClient, unknown>>): ApiClient {
  const get = vi.fn(async <T,>(): Promise<ApiResponse<T>> => ({
    code: 0,
    message: 'ok',
    data: draft as unknown as T,
  }));
  const post = vi.fn(async <T,>(): Promise<ApiResponse<T>> => ({
    code: 0,
    message: 'ok',
    data: { resultId: 'result-001', submittedAt: '2024-01-01T00:00:00Z' } as unknown as T,
  }));
  return { get, post, ...overrides } as unknown as ApiClient;
}

describe('mobileInspectionDraft service', () => {
  it('正常路径：加载草稿并提交测量结果', async () => {
    const api = createFakeApi();
    const service = createMobileInspectionDraftService(api);

    const loaded = await service.loadDraft('draft-001');
    expect(loaded.draftId).toBe('draft-001');
    expect(loaded.items).toHaveLength(2);
    expect(api.get).toHaveBeenCalledWith('/quality/prepareConsumerSelection', {
      draftId: 'draft-001',
    });

    const result = await service.submitDraft('draft-001', items, { i1: '10.5', i2: '20' });
    expect(result.resultId).toBe('result-001');
    expect(api.post).toHaveBeenCalledWith('/inspection/submitResult', {
      draftId: 'draft-001',
      measurements: [
        { itemId: 'i1', value: '10.5' },
        { itemId: 'i2', value: '20' },
      ],
    });
  });

  it('参数非法：draftId 为空或测量值非数字时抛出对应错误码', async () => {
    const api = createFakeApi();
    const service = createMobileInspectionDraftService(api);

    await expect(service.loadDraft('   ')).rejects.toMatchObject({
      code: MobileInspectionDraftErrorCode.INVALID_DRAFT_ID,
    });

    await expect(
      service.submitDraft('draft-001', items, { i1: 'abc', i2: '20' }),
    ).rejects.toMatchObject({ code: MobileInspectionDraftErrorCode.INVALID_MEASUREMENT });

    await expect(
      service.submitDraft('draft-001', items, { i1: '10', i2: '' }),
    ).rejects.toMatchObject({ code: MobileInspectionDraftErrorCode.INVALID_MEASUREMENT });

    expect(api.post).not.toHaveBeenCalled();
  });

  it('重复提交：幂等守卫阻止同一 draftId 二次提交', async () => {
    const api = createFakeApi();
    const service = createMobileInspectionDraftService(api);
    const guard = new SubmitIdempotencyGuard();

    guard.assertNotSubmitted('draft-001');
    const first = await service.submitDraft('draft-001', items, { i1: '10', i2: '20' });
    guard.markSubmitted('draft-001');
    expect(first.resultId).toBe('result-001');
    expect(guard.isSubmitted('draft-001')).toBe(true);

    expect(() => guard.assertNotSubmitted('draft-001')).toThrow(MobileInspectionDraftError);
    expect(() => guard.assertNotSubmitted('draft-001')).toThrowError(
      /请勿重复提交/,
    );
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('API 返回非 0 错误码时抛出 API_FAILED', async () => {
    const api = createFakeApi({
      get: vi.fn(async <T,>(): Promise<ApiResponse<T>> => ({
        code: 500,
        message: '服务异常',
        data: null as unknown as T,
      })),
    });
    const service = createMobileInspectionDraftService(api);
    await expect(service.loadDraft('draft-001')).rejects.toMatchObject({
      code: MobileInspectionDraftErrorCode.API_FAILED,
    });
  });
});

describe('mobileInspectionDraft validators', () => {
  it('validateDraftId 接受合法值', () => {
    expect(() => validateDraftId('draft-001')).not.toThrow();
  });

  it('validateMeasurements 接受合法测量值', () => {
    expect(() => validateMeasurements(items, { i1: '1.5', i2: '2' })).not.toThrow();
  });

  it('validateMeasurements 拒绝空测量项列表', () => {
    expect(() => validateMeasurements([], {})).toThrow(MobileInspectionDraftError);
  });
});
