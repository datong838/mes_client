import { describe, it, expect, vi } from 'vitest';
import {
  BulkEntryError,
  buildIdempotencyKey,
  computeAmount,
  computeTotalAmount,
  submitBulkEntry,
  toPurchaseLines,
  validateRequest,
  type BulkEntryRequest,
  type HttpClient,
  type PurchaseLineInput,
} from './purchaseBulkEntry.js';

const validLine = (overrides: Partial<PurchaseLineInput> = {}): PurchaseLineInput => ({
  materialCode: 'MAT-001',
  materialName: '螺丝',
  quantity: 10,
  unitPrice: 2.5,
  unit: 'PCS',
  supplierCode: 'SUP-01',
  ...overrides,
});

const validRequest = (overrides: Partial<BulkEntryRequest> = {}): BulkEntryRequest => ({
  idempotencyKey: 'pbe-test-key',
  title: '测试采购单',
  lines: [validLine()],
  ...overrides,
});

function makeClient(handler: (path: string, body: unknown) => unknown): HttpClient {
  return {
    async post<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
      return handler(path, body) as TRes;
    },
  };
}

describe('purchaseBulkEntry - 正常路径', () => {
  it('计算行金额与合计金额', () => {
    expect(computeAmount(3, 2.5)).toBe(7.5);
    const lines = toPurchaseLines([
      validLine({ quantity: 3, unitPrice: 2.5 }),
      validLine({ materialCode: 'MAT-002', quantity: 2, unitPrice: 10 }),
    ]);
    expect(lines[0].lineNo).toBe(1);
    expect(lines[1].lineNo).toBe(2);
    expect(computeTotalAmount(lines)).toBe(27.5);
  });

  it('提交成功返回采购单信息', async () => {
    const client = makeClient((path, body) => {
      expect(path).toBe('/api/purchase/bulkEntry');
      const req = body as BulkEntryRequest;
      expect(req.title).toBe('测试采购单');
      return {
        purchaseOrderId: 'PO-1001',
        lineCount: 1,
        totalAmount: 25,
        idempotentReplay: false,
      };
    });
    const res = await submitBulkEntry(client, validRequest());
    expect(res.purchaseOrderId).toBe('PO-1001');
    expect(res.lineCount).toBe(1);
    expect(res.totalAmount).toBe(25);
    expect(res.idempotentReplay).toBe(false);
  });

  it('幂等键对相同内容稳定，对内容变化敏感', () => {
    const a = buildIdempotencyKey('标题', [validLine()]);
    const b = buildIdempotencyKey('标题', [validLine()]);
    const c = buildIdempotencyKey('标题', [validLine({ quantity: 11 })]);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a.startsWith('pbe-')).toBe(true);
  });
});

describe('purchaseBulkEntry - 参数非法', () => {
  it('标题为空抛 E_TITLE_REQUIRED', () => {
    expect(() => validateRequest(validRequest({ title: '  ' }))).toThrowError(BulkEntryError);
    try {
      validateRequest(validRequest({ title: '' }));
    } catch (e) {
      expect((e as BulkEntryError).code).toBe('E_TITLE_REQUIRED');
    }
  });

  it('无明细行抛 E_NO_LINES', () => {
    try {
      validateRequest(validRequest({ lines: [] }));
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(BulkEntryError);
      expect((e as BulkEntryError).code).toBe('E_NO_LINES');
    }
  });

  it('数量非法抛 E_QUANTITY_INVALID 且带行号', () => {
    try {
      validateRequest(validRequest({ lines: [validLine({ quantity: 0 })] }));
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(BulkEntryError);
      expect((e as BulkEntryError).code).toBe('E_QUANTITY_INVALID');
      expect((e as BulkEntryError).lineNo).toBe(1);
    }
  });

  it('物料编码重复抛 E_DUPLICATE_MATERIAL', () => {
    try {
      validateRequest(
        validRequest({
          lines: [validLine(), validLine({ materialCode: 'mat-001' })],
        }),
      );
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(BulkEntryError);
      expect((e as BulkEntryError).code).toBe('E_DUPLICATE_MATERIAL');
    }
  });

  it('提交前校验失败不会调用 HTTP 客户端', async () => {
    const post = vi.fn();
    const client: HttpClient = { post };
    await expect(submitBulkEntry(client, validRequest({ title: '' }))).rejects.toBeInstanceOf(
      BulkEntryError,
    );
    expect(post).not.toHaveBeenCalled();
  });
});

describe('purchaseBulkEntry - 重复提交（幂等）', () => {
  it('相同幂等键重复提交返回原单据并标记 idempotentReplay', async () => {
    const seen = new Map<string, unknown>();
    const client = makeClient((_path, body) => {
      const req = body as BulkEntryRequest;
      const existing = seen.get(req.idempotencyKey);
      if (existing) {
        return { ...(existing as object), idempotentReplay: true };
      }
      const created = {
        purchaseOrderId: 'PO-2001',
        lineCount: req.lines.length,
        totalAmount: 25,
        idempotentReplay: false,
      };
      seen.set(req.idempotencyKey, created);
      return created;
    });

    const req = validRequest();
    const first = await submitBulkEntry(client, req);
    const second = await submitBulkEntry(client, req);

    expect(first.purchaseOrderId).toBe('PO-2001');
    expect(first.idempotentReplay).toBe(false);
    expect(second.purchaseOrderId).toBe('PO-2001');
    expect(second.idempotentReplay).toBe(true);
    expect(seen.size).toBe(1);
  });

  it('相同内容生成的幂等键一致，重复提交只创建一次', async () => {
    const calls: string[] = [];
    const client = makeClient((_path, body) => {
      const req = body as BulkEntryRequest;
      calls.push(req.idempotencyKey);
      return {
        purchaseOrderId: 'PO-3001',
        lineCount: req.lines.length,
        totalAmount: 25,
        idempotentReplay: calls.length > 1,
      };
    });

    const lines = [validLine()];
    const key1 = buildIdempotencyKey('采购单A', lines);
    const key2 = buildIdempotencyKey('采购单A', lines);
    expect(key1).toBe(key2);

    await submitBulkEntry(client, { idempotencyKey: key1, title: '采购单A', lines });
    const res = await submitBulkEntry(client, { idempotencyKey: key2, title: '采购单A', lines });
    expect(calls).toHaveLength(2);
    expect(calls[0]).toBe(calls[1]);
    expect(res.idempotentReplay).toBe(true);
  });

  it('缺少幂等键抛 E_IDEMPOTENCY_KEY_REQUIRED', async () => {
    const client = makeClient(() => ({ purchaseOrderId: 'x', lineCount: 1, totalAmount: 0 }));
    await expect(
      submitBulkEntry(client, validRequest({ idempotencyKey: '' })),
    ).rejects.toMatchObject({ code: 'E_IDEMPOTENCY_KEY_REQUIRED' });
  });
});
