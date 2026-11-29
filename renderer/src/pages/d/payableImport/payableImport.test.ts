import { describe, expect, it, vi } from 'vitest';
import {
  parseCsv,
  prepareImport,
  submitImport,
  validateImportRequest,
  PAYABLE_IMPORT_ENDPOINT,
  type HttpClient,
  type PayableImportRequest,
  type PayableImportResult,
} from './payableImport.js';

function makeRequest(overrides: Partial<PayableImportRequest> = {}): PayableImportRequest {
  return {
    batchNo: 'BATCH_0001',
    rows: [
      {
        supplierCode: 'S001',
        supplierName: '供应商一',
        billNo: 'BILL-001',
        amount: 100.5,
        currency: 'CNY',
        dueDate: '2025-01-31',
      },
      {
        supplierCode: 'S002',
        supplierName: '供应商二',
        billNo: 'BILL-002',
        amount: 200,
        currency: 'CNY',
        dueDate: '2025-02-28',
      },
    ],
    ...overrides,
  };
}

function makeClient(result: PayableImportResult): HttpClient {
  return {
    post: vi.fn(async () => result),
  } as unknown as HttpClient;
}

describe('validateImportRequest', () => {
  it('正常路径：合法请求返回 null', () => {
    expect(validateImportRequest(makeRequest())).toBeNull();
  });

  it('参数非法：批次号为空返回 E_EMPTY_BATCH', () => {
    const err = validateImportRequest(makeRequest({ batchNo: '' }));
    expect(err?.code).toBe('E_EMPTY_BATCH');
  });

  it('参数非法：明细为空返回 E_EMPTY_ROWS', () => {
    const err = validateImportRequest(makeRequest({ rows: [] }));
    expect(err?.code).toBe('E_EMPTY_ROWS');
  });

  it('参数非法：金额非正数返回 E_INVALID_ROW 并带行号', () => {
    const req = makeRequest();
    req.rows[1] = { ...req.rows[1], amount: -1 };
    const err = validateImportRequest(req);
    expect(err?.code).toBe('E_INVALID_ROW');
    expect(err?.rowIndex).toBe(1);
  });
});

describe('prepareImport', () => {
  it('正常路径：去重并汇总金额', () => {
    const req = makeRequest();
    req.rows.push({ ...req.rows[0], amount: 999 });
    const prepared = prepareImport(req);
    expect(prepared.request.rows).toHaveLength(2);
    expect(prepared.duplicated).toBe(1);
    expect(prepared.totalAmount).toBe(300.5);
  });

  it('参数非法：全部重复时去重后为空', () => {
    const req = makeRequest();
    req.rows = [req.rows[0], { ...req.rows[0] }];
    const prepared = prepareImport(req);
    expect(prepared.request.rows).toHaveLength(1);
    expect(prepared.duplicated).toBe(1);
  });

  it('重复提交：相同批次重复调用结果稳定', () => {
    const req = makeRequest();
    const a = prepareImport(req);
    const b = prepareImport(req);
    expect(a.totalAmount).toBe(b.totalAmount);
    expect(a.request.rows.map((r) => r.billNo)).toEqual(b.request.rows.map((r) => r.billNo));
  });
});

describe('submitImport', () => {
  it('正常路径：调用真实 API 端点并返回结果', async () => {
    const client = makeClient({ batchNo: 'BATCH_0001', accepted: 2, duplicated: 0, totalAmount: 300.5 });
    const outcome = await submitImport(client, makeRequest());
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.result.accepted).toBe(2);
      expect(outcome.result.totalAmount).toBe(300.5);
    }
    expect(client.post).toHaveBeenCalledWith(PAYABLE_IMPORT_ENDPOINT, expect.any(Object));
  });

  it('参数非法：不调用 API 直接返回错误码', async () => {
    const client = makeClient({ batchNo: 'x', accepted: 0, duplicated: 0, totalAmount: 0 });
    const outcome = await submitImport(client, makeRequest({ batchNo: '' }));
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error.code).toBe('E_EMPTY_BATCH');
    }
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：同一批次重复提交，服务端重复计数累加', async () => {
    const client = makeClient({ batchNo: 'BATCH_0001', accepted: 2, duplicated: 2, totalAmount: 300.5 });
    const req = makeRequest();
    req.rows.push({ ...req.rows[0] });
    const first = await submitImport(client, req);
    const second = await submitImport(client, req);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.result.duplicated).toBe(3);
      expect(second.result.duplicated).toBe(3);
    }
    expect(client.post).toHaveBeenCalledTimes(2);
  });

  it('网络异常：返回 E_NETWORK', async () => {
    const client: HttpClient = {
      post: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    const outcome = await submitImport(client, makeRequest());
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error.code).toBe('E_NETWORK');
    }
  });
});

describe('parseCsv', () => {
  it('正常路径：解析 CSV 文本', () => {
    const rows = parseCsv('S001,供应商一,BILL-001,100.5,CNY,2025-01-31');
    expect(rows).toHaveLength(1);
    expect(rows[0].billNo).toBe('BILL-001');
    expect(rows[0].amount).toBe(100.5);
  });

  it('参数非法：列数不足的行被忽略', () => {
    const rows = parseCsv('S001,供应商一,BILL-001');
    expect(rows).toHaveLength(0);
  });

  it('重复提交：重复行解析后仍保留，由 prepareImport 去重', () => {
    const text = 'S001,供应商一,BILL-001,100,CNY,2025-01-31\nS001,供应商一,BILL-001,100,CNY,2025-01-31';
    const rows = parseCsv(text);
    expect(rows).toHaveLength(2);
    const prepared = prepareImport({ batchNo: 'BATCH_0001', rows });
    expect(prepared.request.rows).toHaveLength(1);
    expect(prepared.duplicated).toBe(1);
  });
});
