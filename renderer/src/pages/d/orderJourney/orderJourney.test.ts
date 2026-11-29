import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  createHttpOrderJourneyApi,
  OrderJourneyError,
  validateOrderNo,
  type OrderJourneyApi,
  type OrderJourneyResult,
} from './orderJourney.js';

interface TestServer {
  server: Server;
  baseUrl: string;
  close: () => Promise<void>;
}

function startServer(
  handler: (req: IncomingMessage, res: ServerResponse) => void,
): Promise<TestServer> {
  return new Promise((resolve, reject) => {
    const server = createServer(handler);
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address() as AddressInfo;
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`,
        close: () =>
          new Promise<void>((res, rej) => {
            server.close((err) => (err ? rej(err) : res()));
          }),
      });
    });
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(payload);
}

const SAMPLE: OrderJourneyResult = {
  orderNo: 'ORD-2024-0001',
  customerName: '示例客户',
  batches: [
    {
      batchNo: 'B-001',
      status: 'DELIVERED',
      plannedDeliveryDate: '2024-05-01',
      actualDeliveryDate: '2024-05-02',
      quantity: 100,
      remark: '首批',
    },
    {
      batchNo: 'B-002',
      status: 'IN_PROGRESS',
      plannedDeliveryDate: '2024-05-10',
      actualDeliveryDate: null,
      quantity: 50,
      remark: null,
    },
  ],
};

let ctx: TestServer | null = null;

afterEach(async () => {
  if (ctx) {
    await ctx.close();
    ctx = null;
  }
});

describe('validateOrderNo', () => {
  it('接受合法订单号并去除首尾空白', () => {
    expect(validateOrderNo('  ORD-2024-0001  ')).toBe('ORD-2024-0001');
  });

  it('拒绝非法订单号并抛出 INVALID_ORDER_NO', () => {
    expect(() => validateOrderNo('ab')).toThrowError(OrderJourneyError);
    try {
      validateOrderNo('bad order!');
    } catch (err) {
      expect((err as OrderJourneyError).code).toBe('INVALID_ORDER_NO');
    }
  });

  it('拒绝空字符串', () => {
    expect(() => validateOrderNo('   ')).toThrowError(/订单号格式非法/);
  });
});

describe('createHttpOrderJourneyApi', () => {
  beforeEach(() => {
    ctx = null;
  });

  it('正常路径：从真实 HTTP 服务拉取批次明细', async () => {
    ctx = await startServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      expect(url.pathname).toBe('/api/tnet/page/orderJourney');
      expect(url.searchParams.get('orderNo')).toBe('ORD-2024-0001');
      sendJson(res, 200, { code: 0, message: 'ok', data: SAMPLE });
    });

    const api: OrderJourneyApi = createHttpOrderJourneyApi({ baseUrl: ctx.baseUrl });
    const result = await api.fetchOrderJourney('ORD-2024-0001');
    expect(result.orderNo).toBe('ORD-2024-0001');
    expect(result.batches).toHaveLength(2);
    expect(result.batches[0]?.batchNo).toBe('B-001');
  });

  it('参数非法：本地校验直接拒绝，不发起请求', async () => {
    let hit = 0;
    ctx = await startServer((_req, res) => {
      hit += 1;
      sendJson(res, 200, { code: 0, message: 'ok', data: SAMPLE });
    });

    const api = createHttpOrderJourneyApi({ baseUrl: ctx.baseUrl });
    await expect(api.fetchOrderJourney('x')).rejects.toMatchObject({
      code: 'INVALID_ORDER_NO',
    });
    expect(hit).toBe(0);
  });

  it('重复提交（幂等）：相同订单号多次请求返回一致结果', async () => {
    let hit = 0;
    ctx = await startServer((_req, res) => {
      hit += 1;
      sendJson(res, 200, { code: 0, message: 'ok', data: SAMPLE });
    });

    const api = createHttpOrderJourneyApi({ baseUrl: ctx.baseUrl });
    const first = await api.fetchOrderJourney('ORD-2024-0001');
    const second = await api.fetchOrderJourney('ORD-2024-0001');
    expect(second).toEqual(first);
    expect(hit).toBe(2);
  });

  it('订单不存在：404 映射为 NOT_FOUND', async () => {
    ctx = await startServer((_req, res) => {
      sendJson(res, 404, { code: 404, message: 'not found', data: null });
    });

    const api = createHttpOrderJourneyApi({ baseUrl: ctx.baseUrl });
    await expect(api.fetchOrderJourney('ORD-9999-9999')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('业务错误码非 0：映射为 SERVER_ERROR', async () => {
    ctx = await startServer((_req, res) => {
      sendJson(res, 200, { code: 5001, message: '内部错误', data: null });
    });

    const api = createHttpOrderJourneyApi({ baseUrl: ctx.baseUrl });
    await expect(api.fetchOrderJourney('ORD-2024-0001')).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
  });
});
