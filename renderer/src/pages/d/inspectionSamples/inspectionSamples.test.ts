import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  validateMeasurement,
  submitMeasurement,
  fetchSamples,
  fetchConsumerSelection,
  resetIdempotencyStore,
  type ApiClient,
  type MeasurementInput,
  type InspectionSample,
  type ConsumerSelection,
} from './inspectionSamples.js';

function createMockApi(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [] })),
    post: vi.fn(async () => ({ ok: true, resultId: 'R-001', submittedAt: new Date().toISOString() })),
    ...overrides,
  } as ApiClient;
}

describe('validateMeasurement', () => {
  it('正常路径：合法输入返回 null', () => {
    const input: MeasurementInput = { sampleId: 'S-1', measuredValue: 12.5, unit: 'mg' };
    expect(validateMeasurement(input)).toBeNull();
  });

  it('参数非法：空样品编号返回 E_INVALID_SAMPLE', () => {
    const err = validateMeasurement({ sampleId: '', measuredValue: 1, unit: 'mg' });
    expect(err?.code).toBe('E_INVALID_SAMPLE');
  });

  it('参数非法：负数测量值返回 E_INVALID_VALUE', () => {
    const err = validateMeasurement({ sampleId: 'S-1', measuredValue: -1, unit: 'mg' });
    expect(err?.code).toBe('E_INVALID_VALUE');
  });

  it('参数非法：空单位返回 E_INVALID_UNIT', () => {
    const err = validateMeasurement({ sampleId: 'S-1', measuredValue: 1, unit: '  ' });
    expect(err?.code).toBe('E_INVALID_UNIT');
  });
});

describe('submitMeasurement', () => {
  beforeEach(() => {
    resetIdempotencyStore();
  });

  it('正常路径：调用真 API 并返回结果编号', async () => {
    const api = createMockApi();
    const outcome = await submitMeasurement(api, { sampleId: 'S-1', measuredValue: 10, unit: 'mg' });
    expect(outcome.ok).toBe(true);
    expect(outcome.response?.resultId).toBe('R-001');
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 API 并返回错误码', async () => {
    const api = createMockApi();
    const outcome = await submitMeasurement(api, { sampleId: '', measuredValue: 10, unit: 'mg' });
    expect(outcome.ok).toBe(false);
    expect(outcome.error?.code).toBe('E_INVALID_SAMPLE');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('重复提交：第二次返回 E_DUPLICATE_SUBMIT 且不重复调用 API', async () => {
    const api = createMockApi();
    const input: MeasurementInput = { sampleId: 'S-2', measuredValue: 5, unit: 'g' };
    const first = await submitMeasurement(api, input);
    const second = await submitMeasurement(api, input);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.error?.code).toBe('E_DUPLICATE_SUBMIT');
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('网络异常：返回 E_NETWORK', async () => {
    const api = createMockApi({
      post: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const outcome = await submitMeasurement(api, { sampleId: 'S-3', measuredValue: 1, unit: 'mg' });
    expect(outcome.ok).toBe(false);
    expect(outcome.error?.code).toBe('E_NETWORK');
  });
});

describe('fetchSamples / fetchConsumerSelection', () => {
  it('正常路径：返回样品列表', async () => {
    const sample: InspectionSample = {
      id: 'S-1',
      sampleNo: 'SN-001',
      productName: '样品A',
      batchNo: 'B-1',
      quantity: 10,
      unit: 'g',
      status: 'pending',
      createdAt: new Date().toISOString(),
    } as unknown as InspectionSample;
    const api = createMockApi({ get: vi.fn(async () => ({ items: [sample] })) } as unknown as Parameters<typeof createMockApi>[0]);
    const list = await fetchSamples(api);
    expect(list).toHaveLength(1);
    expect(list[0].sampleNo).toBe('SN-001');
  });

  it('参数非法：返回非数组时降级为空数组', async () => {
    const api = createMockApi({
      get: vi.fn(async () => ({ items: null as unknown as InspectionSample[] })),
    } as unknown as Parameters<typeof createMockApi>[0]);
    const list = await fetchSamples(api);
    expect(list).toEqual([]);
  });

  it('重复调用：消费者选择接口可重复拉取且结果一致', async () => {
    const consumer: ConsumerSelection = { consumerId: 'C-1', consumerName: '张三', department: '质检部' } as unknown as ConsumerSelection;
    const api = createMockApi({ get: vi.fn(async () => ({ items: [consumer] })) } as unknown as Parameters<typeof createMockApi>[0]);
    const a = await fetchConsumerSelection(api);
    const b = await fetchConsumerSelection(api);
    expect(a).toEqual(b);
    expect(api.get).toHaveBeenCalledTimes(2);
  });
});
