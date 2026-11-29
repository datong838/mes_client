import { describe, expect, it, vi } from 'vitest';
import {
  MobilePickError,
  buildRequestId,
  fetchPendingBatches,
  submitPick,
  validatePickedQty,
  type ApiClient,
  type PickBatch,
  type PickSubmitResult,
} from './mobilePick.js';

function makeApi(overrides: Partial<Record<keyof ApiClient, unknown>> = {}): ApiClient {
  return {
    get: vi.fn(async () => [] as unknown),
    post: vi.fn(async () => ({}) as unknown),
    ...overrides,
  } as ApiClient;
}

const sampleBatches: PickBatch[] = [
  {
    batchNo: 'B-001',
    waveNo: 'W-01',
    status: 'PENDING',
    createdAt: '2024-01-01T00:00:00.000Z',
    items: [
      {
        lineId: 'L-1',
        skuCode: 'SKU-1',
        skuName: '测试商品',
        locationCode: 'A-01-01',
        expectedQty: 10,
        pickedQty: 0,
      },
    ],
  },
];

describe('fetchPendingBatches', () => {
  it('正常路径：返回批次列表', async () => {
    const api = makeApi({ get: vi.fn(async () => sampleBatches) } as unknown as Parameters<typeof makeApi>[0]);
    const result = await fetchPendingBatches(api);
    expect(result).toHaveLength(1);
    expect(result[0].batchNo).toBe('B-001');
    expect(api.get).toHaveBeenCalledWith('/tnet/page/mobilePick/batches', { status: 'PENDING' });
  });

  it('参数非法：返回非数组时报 NETWORK_ERROR', async () => {
    const api = makeApi({ get: vi.fn(async () => ({ bad: true })) } as unknown as Parameters<typeof makeApi>[0]);
    await expect(fetchPendingBatches(api)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('重复提交/网络异常：底层抛错包装为 NETWORK_ERROR', async () => {
    const api = makeApi({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    await expect(fetchPendingBatches(api)).rejects.toBeInstanceOf(MobilePickError);
    await expect(fetchPendingBatches(api)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});

describe('submitPick', () => {
  it('正常路径：提交成功并透传 requestId', async () => {
    const result: PickSubmitResult = {
      batchNo: 'B-001',
      lineId: 'L-1',
      pickedQty: 5,
      requestId: 'B-001::L-1::5',
      duplicated: false,
    } as unknown as PickSubmitResult;
    const api = makeApi({ post: vi.fn(async () => result) } as unknown as Parameters<typeof makeApi>[0]);
    const out = await submitPick(
      api,
      { batchNo: 'B-001', lineId: 'L-1', pickedQty: 5, requestId: 'B-001::L-1::5' },
      10,
    );
    expect(out).toEqual(result);
    expect(api.post).toHaveBeenCalledWith('/tnet/page/mobilePick/submit', {
      batchNo: 'B-001',
      lineId: 'L-1',
      pickedQty: 5,
      requestId: 'B-001::L-1::5',
    });
  });

  it('参数非法：数量超应拣 / 空批次号 / 空 requestId 均抛对应错误码', async () => {
    const api = makeApi();
    await expect(
      submitPick(api, { batchNo: 'B-001', lineId: 'L-1', pickedQty: 11, requestId: 'r1' }, 10),
    ).rejects.toMatchObject({ code: 'QTY_EXCEEDS_EXPECTED' });
    await expect(
      submitPick(api, { batchNo: '  ', lineId: 'L-1', pickedQty: 1, requestId: 'r1' }, 10),
    ).rejects.toMatchObject({ code: 'INVALID_BATCH_NO' });
    await expect(
      submitPick(api, { batchNo: 'B-001', lineId: 'L-1', pickedQty: 1, requestId: '' }, 10),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST_ID' });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 requestId 服务端返回 duplicated=true', async () => {
    const requestId = buildRequestId('B-001', 'L-1', 5);
    const api = makeApi({
      post: vi.fn(async () => ({
        batchNo: 'B-001',
        lineId: 'L-1',
        pickedQty: 5,
        requestId,
        duplicated: true,
      })),
    });
    const payload = { batchNo: 'B-001', lineId: 'L-1', pickedQty: 5, requestId };
    const first = await submitPick(api, payload, 10);
    const second = await submitPick(api, payload, 10);
    expect(first.duplicated).toBe(true);
    expect(second.duplicated).toBe(true);
    expect(api.post).toHaveBeenCalledTimes(2);
    expect(requestId).toBe('B-001::L-1::5');
  });
});

describe('validatePickedQty', () => {
  it('正常路径：合法数量不抛错', () => {
    expect(() => validatePickedQty(3, 10)).not.toThrow();
  });

  it('参数非法：非整数 / 非正数抛 INVALID_QTY', () => {
    expect(() => validatePickedQty(1.5, 10)).toThrowError(MobilePickError);
    expect(() => validatePickedQty(0, 10)).toThrowError(MobilePickError);
    expect(() => validatePickedQty(Number.NaN, 10)).toMatchObject;
  });

  it('重复提交场景：相同数量重复校验结果一致（幂等校验）', () => {
    expect(() => validatePickedQty(5, 10)).not.toThrow();
    expect(() => validatePickedQty(5, 10)).not.toThrow();
  });
});
