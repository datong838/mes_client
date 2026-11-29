import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  buildIdempotencyKey,
  fetchDeliveryInfo,
  submitDeliveryChangeDraft,
  validateDraftInput,
  type DeliveryChangeDraftInput,
  type DeliveryChangeDraftResult,
  type DeliveryInfo,
  type HttpClient,
} from './orderDeliveryChangeDraft.js';

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(),
    post: vi.fn(),
    ...overrides,
  };
}

const validInput: DeliveryChangeDraftInput = {
  orderId: 'ORD-1001',
  newDeliveryDate: '2025-06-30',
  reason: '客户要求延期',
  remark: '已与客户确认',
};

describe('validateDraftInput', () => {
  it('正常路径：合法输入返回 null', () => {
    expect(validateDraftInput(validInput)).toBeNull();
  });

  it('参数非法：订单号非法返回 INVALID_ORDER_ID', () => {
    expect(validateDraftInput({ ...validInput, orderId: 'bad id!' })).toBe('INVALID_ORDER_ID');
  });

  it('参数非法：交期格式错误返回 INVALID_DELIVERY_DATE', () => {
    expect(validateDraftInput({ ...validInput, newDeliveryDate: '2025/06/30' })).toBe(
      'INVALID_DELIVERY_DATE',
    );
  });

  it('参数非法：原因为空返回 INVALID_REASON', () => {
    expect(validateDraftInput({ ...validInput, reason: ' ' })).toBe('INVALID_REASON');
  });
});

describe('fetchDeliveryInfo', () => {
  it('正常路径：调用真 API 并返回交期信息', async () => {
    const info: DeliveryInfo = {
      orderId: 'ORD-1001',
      orderNo: 'SO-1001',
      customerName: 'ACME',
      currentDeliveryDate: '2025-06-15',
      status: 'CONFIRMED',
    };
    const get = vi.fn().mockResolvedValue(info);
    const client = makeClient({ get });
    const result = await fetchDeliveryInfo(client, 'ORD-1001');
    expect(result).toEqual(info);
    expect(get).toHaveBeenCalledWith('/tnet/order/ORD-1001/delivery');
  });

  it('参数非法：订单号非法抛 INVALID_ORDER_ID', async () => {
    const client = makeClient();
    await expect(fetchDeliveryInfo(client, '')).rejects.toMatchObject({
      code: 'INVALID_ORDER_ID',
    });
  });

  it('重复提交/网络错误：底层异常包装为 NETWORK_ERROR', async () => {
    const get = vi.fn().mockRejectedValue(new Error('boom'));
    const client = makeClient({ get });
    await expect(fetchDeliveryInfo(client, 'ORD-1001')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});

describe('submitDeliveryChangeDraft', () => {
  it('正常路径：提交草稿并携带幂等键', async () => {
    const res: DeliveryChangeDraftResult = {
      draftId: 'DCD-1',
      orderId: 'ORD-1001',
      newDeliveryDate: '2025-06-30',
      status: 'SUBMITTED',
      createdAt: '2025-06-01T00:00:00Z',
    };
    const post = vi.fn().mockResolvedValue(res);
    const client = makeClient({ post });
    const result = await submitDeliveryChangeDraft(client, validInput);
    expect(result).toEqual(res);
    expect(post).toHaveBeenCalledTimes(1);
    const [url, body, headers] = post.mock.calls[0] as [string, unknown, Record<string, string>];
    expect(url).toBe('/tnet/order/ORD-1001/deliveryChangeDraft');
    expect(body).toMatchObject({ orderId: 'ORD-1001', newDeliveryDate: '2025-06-30' });
    expect(headers['Idempotency-Key']).toBe(buildIdempotencyKey(validInput));
  });

  it('参数非法：不调用 API 直接抛错', async () => {
    const post = vi.fn();
    const client = makeClient({ post });
    await expect(
      submitDeliveryChangeDraft(client, { ...validInput, newDeliveryDate: 'x' }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：相同输入产生相同幂等键，后端 409 映射为 DUPLICATE_SUBMIT', async () => {
    const key1 = buildIdempotencyKey(validInput);
    const key2 = buildIdempotencyKey({ ...validInput });
    expect(key1).toBe(key2);

    const post = vi.fn().mockRejectedValue(new Error('409 duplicate submit'));
    const client = makeClient({ post });
    await expect(submitDeliveryChangeDraft(client, validInput)).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMIT',
    });
  });
});
