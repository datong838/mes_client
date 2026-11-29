import { describe, expect, it, vi } from 'vitest';
import {
  BlindStocktakeError,
  BlindStocktakeErrorCode,
  BlindStocktakeService,
  buildSubmitPayload,
  makeIdempotencyKey,
  validateCountedQty,
  validateOrderNo,
  type BlindStocktakeLine,
  type BlindStocktakeOrder,
  type HttpClient,
  type SubmitBlindStocktakeResponse,
} from './blindStocktake.js';

const LINES: BlindStocktakeLine[] = [
  { lineId: 'L1', skuCode: 'SKU-1', skuName: '螺丝', locationCode: 'A-01', bookQty: 10, countedQty: null },
  { lineId: 'L2', skuCode: 'SKU-2', skuName: '螺母', locationCode: 'A-02', bookQty: 20, countedQty: null },
];

const ORDER: BlindStocktakeOrder = {
  orderNo: 'BST-20240101-001',
  warehouseCode: 'WH-01',
  status: 'COUNTING',
  lines: LINES,
};

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ORDER),
    post: vi.fn(async () => ({ orderNo: ORDER.orderNo, accepted: 2, status: 'SUBMITTED' }) as SubmitBlindStocktakeResponse),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateOrderNo', () => {
  it('正常路径：合法单号返回 trim 后的值', () => {
    expect(validateOrderNo('  BST-20240101-001  ')).toBe('BST-20240101-001');
  });

  it('参数非法：空串/过短/含非法字符抛 INVALID_ORDER_NO', () => {
    for (const bad of ['', '  ', 'ab', 'BST 001', 'BST@001']) {
      try {
        validateOrderNo(bad);
        throw new Error('should throw');
      } catch (err) {
        expect(err).toBeInstanceOf(BlindStocktakeError);
        expect((err as BlindStocktakeError).code).toBe(BlindStocktakeErrorCode.INVALID_ORDER_NO);
      }
    }
  });

  it('重复提交：同一单号多次校验结果稳定（幂等）', () => {
    const a = validateOrderNo('BST-20240101-001');
    const b = validateOrderNo('BST-20240101-001');
    expect(a).toBe(b);
  });
});

describe('validateCountedQty', () => {
  it('正常路径：字符串与数字均可解析为非负整数', () => {
    expect(validateCountedQty('12')).toBe(12);
    expect(validateCountedQty(0)).toBe(0);
  });

  it('参数非法：空值/负数/小数/非数字抛 INVALID_QTY', () => {
    for (const bad of ['', null, undefined, '-1', '1.5', 'abc']) {
      try {
        validateCountedQty(bad as string | number | null | undefined);
        throw new Error('should throw');
      } catch (err) {
        expect(err).toBeInstanceOf(BlindStocktakeError);
        expect((err as BlindStocktakeError).code).toBe(BlindStocktakeErrorCode.INVALID_QTY);
      }
    }
  });

  it('重复提交：相同输入多次解析结果一致', () => {
    expect(validateCountedQty('7')).toBe(validateCountedQty('7'));
  });
});

describe('buildSubmitPayload / makeIdempotencyKey', () => {
  it('正常路径：仅收集已填写行并生成载荷', () => {
    const payload = buildSubmitPayload(
      'BST-20240101-001',
      { L1: '8', L2: '' },
      LINES,
      'idem-key-0001',
    );
    expect(payload.orderNo).toBe('BST-20240101-001');
    expect(payload.lines).toEqual([{ lineId: 'L1', countedQty: 8 }]);
    expect(payload.idempotencyKey).toBe('idem-key-0001');
  });

  it('参数非法：全部为空抛 EMPTY_LINES，非法数量抛 INVALID_QTY', () => {
    try {
      buildSubmitPayload('BST-20240101-001', { L1: '', L2: '' }, LINES, 'idem-key-0001');
      throw new Error('should throw');
    } catch (err) {
      expect((err as BlindStocktakeError).code).toBe(BlindStocktakeErrorCode.EMPTY_LINES);
    }
    try {
      buildSubmitPayload('BST-20240101-001', { L1: '-3' }, LINES, 'idem-key-0001');
      throw new Error('should throw');
    } catch (err) {
      expect((err as BlindStocktakeError).code).toBe(BlindStocktakeErrorCode.INVALID_QTY);
    }
  });

  it('重复提交：相同内容生成相同幂等键（与行顺序无关）', () => {
    const k1 = makeIdempotencyKey('BST-20240101-001', [
      { lineId: 'L1', countedQty: 8 },
      { lineId: 'L2', countedQty: 3 },
    ]);
    const k2 = makeIdempotencyKey('BST-20240101-001', [
      { lineId: 'L2', countedQty: 3 },
      { lineId: 'L1', countedQty: 8 },
    ]);
    expect(k1).toBe(k2);
  });
});

describe('BlindStocktakeService', () => {
  it('正常路径：load 调用真实 API 并返回盘点单', async () => {
    const http = makeHttp();
    const service = new BlindStocktakeService(http);
    const order = await service.load('BST-20240101-001');
    expect(order.orderNo).toBe('BST-20240101-001');
    expect(http.get).toHaveBeenCalledWith('/tnet/blind-stocktake/order', {
      orderNo: 'BST-20240101-001',
    });
  });

  it('参数非法：load 非法单号不发起请求并抛 INVALID_ORDER_NO', async () => {
    const http = makeHttp();
    const service = new BlindStocktakeService(http);
    await expect(service.load('x')).rejects.toMatchObject({
      code: BlindStocktakeErrorCode.INVALID_ORDER_NO,
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：submit 携带稳定幂等键，服务端 409 映射为 DUPLICATE_SUBMIT', async () => {
    const post = vi.fn(async () => {
      const err = Object.assign(new Error('conflict'), { status: 409 });
      throw err;
    });
    const http = makeHttp({ post: post as unknown as HttpClient['post'] });
    const service = new BlindStocktakeService(http);

    await expect(
      service.submit('BST-20240101-001', { L1: '8' }, LINES),
    ).rejects.toMatchObject({ code: BlindStocktakeErrorCode.DUPLICATE_SUBMIT });

    const firstCall = post.mock.calls[0] as unknown as [string, unknown, Record<string, string>];
    expect(firstCall[0]).toBe('/tnet/blind-stocktake/submit');
    expect(firstCall[2]['Idempotency-Key']).toContain('bst:BST-20240101-001:');
  });
});
