import { describe, expect, it } from 'vitest';

import {
  createReceiptSubmitter,
  createReceivingApi,
  describeValidationError,
  validateSubmitInput,
} from './warehouseMobileReceiving.js';
import type {
  HttpClient,
  HttpRequest,
  HttpResponse,
  ReceiptSubmitInput,
  ReceivingOrder,
} from './warehouseMobileReceiving.js';

interface FakeResponse {
  status: number;
  data: unknown;
}

interface FakeClient {
  client: HttpClient;
  calls: HttpRequest[];
}

function createFakeClient(handler: (request: HttpRequest) => FakeResponse): FakeClient {
  const calls: HttpRequest[] = [];
  const client: HttpClient = {
    request<T>(request: HttpRequest): Promise<HttpResponse<T>> {
      calls.push(request);
      const response = handler(request);
      return Promise.resolve({ status: response.status, data: response.data as T });
    },
  };
  return { client, calls };
}

const orderFixture: ReceivingOrder = {
  orderNo: 'RCV-0001',
  supplierName: '华东供应商',
  warehouseCode: 'WH-A',
  status: 'PENDING',
  lines: [
    { lineId: 'L1', materialCode: 'MAT-001', materialName: '螺栓 M6', unit: 'PCS', expectedQty: 10, receivedQty: 0 },
    { lineId: 'L2', materialCode: 'MAT-002', materialName: '垫片', unit: 'PCS', expectedQty: 5, receivedQty: 0 },
  ],
};

describe('warehouseMobileReceiving 移动来料收货', () => {
  it('正常路径：加载收货单与提交收货均走真实 API 路径', async () => {
    const fake = createFakeClient((request) => {
      if (request.method === 'GET' && request.path === '/inventory/mobile-receiving/orders/RCV-0001') {
        return { status: 200, data: { code: 'OK', data: orderFixture } };
      }
      if (request.method === 'POST' && request.path === '/inventory/mobile-receiving/receipts') {
        return {
          status: 200,
          data: { code: 'OK', data: { receiptNo: 'RCPT-0001', orderNo: 'RCV-0001', acceptedQty: 8 } },
        };
      }
      return { status: 404, data: { code: 'ERR_NOT_FOUND', message: '接口不存在' } };
    });

    const api = createReceivingApi(fake.client);

    const loaded = await api.loadOrder('RCV-0001');
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) {
      throw new Error(`期望加载成功，实际错误：${loaded.code}`);
    }
    expect(loaded.data.orderNo).toBe('RCV-0001');
    expect(loaded.data.lines).toHaveLength(2);

    const submitted = await api.submitReceipt({
      orderNo: 'RCV-0001',
      requestId: 'req-001',
      lines: [
        { lineId: 'L1', receivedQty: 4 },
        { lineId: 'L2', receivedQty: 4 },
      ],
    });
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) {
      throw new Error(`期望提交成功，实际错误：${submitted.code}`);
    }
    expect(submitted.data.receiptNo).toBe('RCPT-0001');
    expect(submitted.data.acceptedQty).toBe(8);

    expect(fake.calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      'GET /inventory/mobile-receiving/orders/RCV-0001',
      'POST /inventory/mobile-receiving/receipts',
    ]);
    expect(fake.calls[0]?.body).toBeUndefined();
    expect(fake.calls[1]?.headers?.['x-idempotency-key']).toBe('req-001');
  });

  it('参数非法：校验返回错误码且不发出任何请求', async () => {
    const fake = createFakeClient(() => ({ status: 200, data: { code: 'OK', data: {} } }));
    const submitter = createReceiptSubmitter(createReceivingApi(fake.client));

    expect(validateSubmitInput(null)).toBe('ERR_ORDER_NO_EMPTY');
    expect(validateSubmitInput(undefined)).toBe('ERR_ORDER_NO_EMPTY');
    expect(
      validateSubmitInput({ orderNo: '   ', requestId: 'r-1', lines: [{ lineId: 'L1', receivedQty: 1 }] }),
    ).toBe('ERR_ORDER_NO_EMPTY');
    expect(
      validateSubmitInput({ orderNo: 'RCV-1', requestId: '', lines: [{ lineId: 'L1', receivedQty: 1 }] }),
    ).toBe('ERR_REQUEST_ID_EMPTY');
    expect(validateSubmitInput({ orderNo: 'RCV-1', requestId: 'r-1', lines: [] })).toBe('ERR_NO_LINES');
    expect(
      validateSubmitInput({ orderNo: 'RCV-1', requestId: 'r-1', lines: [{ lineId: 'L1', receivedQty: Number.NaN }] }),
    ).toBe('ERR_QTY_NOT_NUMBER');
    expect(
      validateSubmitInput({ orderNo: 'RCV-1', requestId: 'r-1', lines: [{ lineId: 'L1', receivedQty: -1 }] }),
    ).toBe('ERR_QTY_NEGATIVE');

    const failed = await submitter.submit({ orderNo: '', requestId: 'r-1', lines: [] });
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.code).toBe('ERR_ORDER_NO_EMPTY');
      expect(failed.message).toBe('收货单号不能为空');
    }
    expect(fake.calls).toHaveLength(0);
    expect(describeValidationError('ERR_QTY_NEGATIVE')).toContain('不能小于 0');
  });

  it('重复提交：同一 requestId 并发与重复提交只发一次请求（幂等）', async () => {
    let postCount = 0;
    const fake = createFakeClient((request) => {
      if (request.method === 'POST') {
        postCount += 1;
        return {
          status: 200,
          data: { code: 'OK', data: { receiptNo: 'RCPT-9', orderNo: 'RCV-9', acceptedQty: 3 } },
        };
      }
      return { status: 404, data: { code: 'ERR_NOT_FOUND', message: '接口不存在' } };
    });
    const submitter = createReceiptSubmitter(createReceivingApi(fake.client));
    const input: ReceiptSubmitInput = {
      orderNo: 'RCV-9',
      requestId: 'idem-1',
      lines: [{ lineId: 'L1', receivedQty: 3 }],
    };

    const [first, second] = await Promise.all([submitter.submit(input), submitter.submit(input)]);
    const third = await submitter.submit(input);

    expect(postCount).toBe(1);
    expect(fake.calls).toHaveLength(1);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third.ok).toBe(true);
    if (first.ok && second.ok && third.ok) {
      expect(third.data.receiptNo).toBe('RCPT-9');
      expect(second.data.orderNo).toBe('RCV-9');
    }
    expect(submitter.pendingCount()).toBe(0);

    const other = await submitter.submit({
      orderNo: 'RCV-9',
      requestId: 'idem-2',
      lines: [{ lineId: 'L1', receivedQty: 1 }],
    });
    expect(other.ok).toBe(true);
    expect(postCount).toBe(2);
  });

  it('错误处理：服务端业务错误与网络异常均转换为错误码', async () => {
    const business = createFakeClient(() => ({
      status: 200,
      data: { code: 'ERR_STOCK_LOCKED', message: '库存已被锁定' },
    }));
    const api = createReceivingApi(business.client);
    const failed = await api.submitReceipt({
      orderNo: 'RCV-2',
      requestId: 'req-2',
      lines: [{ lineId: 'L1', receivedQty: 1 }],
    });
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.code).toBe('ERR_STOCK_LOCKED');
      expect(failed.message).toBe('库存已被锁定');
    }

    const throwing: HttpClient = {
      request<T>(_request: HttpRequest): Promise<HttpResponse<T>> {
        return Promise.reject(new Error('socket hang up'));
      },
    };
    const networkFailed = await createReceivingApi(throwing).loadOrder('RCV-3');
    expect(networkFailed.ok).toBe(false);
    if (!networkFailed.ok) {
      expect(networkFailed.code).toBe('ERR_NETWORK');
      expect(networkFailed.message).toContain('socket hang up');
    }
  });
});
