import { describe, expect, it, vi } from 'vitest';
import {
  BillTrackingError,
  BillTrackingService,
  ErrorCode,
  buildIdempotencyKey,
  canCancelEndorsement,
  canFollowUp,
  validateAction,
  validateQuery,
  type BillTrackingPage,
  type BillTrackingRow,
  type FollowUpResult,
  type HttpClient,
} from './billTracking.js';

function makeRow(overrides: Partial<BillTrackingRow> = {}): BillTrackingRow {
  return {
    billNo: 'BILL-000001',
    drawer: '甲公司',
    payee: '乙公司',
    amount: 100000,
    currency: 'CNY',
    issueDate: '2024-01-01',
    dueDate: '2024-07-01',
    status: 'ENDORSED',
    lastFollowUpAt: null,
    remark: '',
    ...overrides,
  };
}

function makePage(rows: BillTrackingRow[]): BillTrackingPage {
  return { rows, total: rows.length, page: 1, pageSize: 20 };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => makePage([makeRow()])),
    post: vi.fn(async () => ({
      billNo: 'BILL-000001',
      status: 'ENDORSED',
      lastFollowUpAt: '2024-02-01T00:00:00Z',
      idempotentReplay: false,
    })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：补全默认值', () => {
    const q = validateQuery({});
    expect(q).toEqual({ keyword: '', status: 'ALL', page: 1, pageSize: 20 });
  });

  it('参数非法：page/pageSize/status/keyword', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(BillTrackingError);
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(BillTrackingError);
    expect(() => validateQuery({ status: 'BAD' as never })).toThrowError(BillTrackingError);
    expect(() => validateQuery({ keyword: 'x'.repeat(65) })).toThrowError(BillTrackingError);
    try {
      validateQuery({ page: -1 });
    } catch (err) {
      expect((err as BillTrackingError).code).toBe(ErrorCode.INVALID_QUERY);
    }
  });

  it('重复提交：相同查询参数返回稳定结果', () => {
    const a = validateQuery({ keyword: ' 甲 ', status: 'ENDORSED', page: 2, pageSize: 10 });
    const b = validateQuery({ keyword: ' 甲 ', status: 'ENDORSED', page: 2, pageSize: 10 });
    expect(a).toEqual(b);
  });
});

describe('validateAction', () => {
  it('正常路径：合法跟进载荷', () => {
    const p = validateAction({
      billNo: 'BILL-000001',
      action: 'FOLLOW_UP',
      remark: ' 跟进 ',
      idempotencyKey: 'BILL-000001:FOLLOW_UP:abc12345',
    });
    expect(p.billNo).toBe('BILL-000001');
    expect(p.remark).toBe('跟进');
  });

  it('参数非法：billNo/action/idempotencyKey', () => {
    expect(() => validateAction({ billNo: 'x', action: 'FOLLOW_UP', idempotencyKey: 'k'.repeat(10) })).toThrowError(
      BillTrackingError,
    );
    expect(() =>
      validateAction({ billNo: 'BILL-000001', action: 'BAD' as never, idempotencyKey: 'k'.repeat(10) }),
    ).toThrowError(BillTrackingError);
    expect(() =>
      validateAction({ billNo: 'BILL-000001', action: 'FOLLOW_UP', idempotencyKey: 'short' }),
    ).toThrowError(BillTrackingError);
  });

  it('重复提交：相同幂等键生成一致', () => {
    const key1 = buildIdempotencyKey('BILL-000001', 'FOLLOW_UP', 'nonce-1');
    const key2 = buildIdempotencyKey('BILL-000001', 'FOLLOW_UP', 'nonce-1');
    expect(key1).toBe(key2);
    expect(key1).toBe('BILL-000001:FOLLOW_UP:nonce-1');
  });
});

describe('BillTrackingService', () => {
  it('正常路径：list 调用真 API 并透传参数', async () => {
    const http = makeHttp();
    const service = new BillTrackingService(http);
    const res = await service.list({ keyword: '甲', status: 'ENDORSED', page: 1, pageSize: 20 });
    expect(res.rows).toHaveLength(1);
    expect(http.get).toHaveBeenCalledWith('/list', {
      page: 1,
      pageSize: 20,
      status: 'ENDORSED',
      keyword: '甲',
    });
  });

  it('参数非法：list 在调用 HTTP 前抛错', async () => {
    const http = makeHttp();
    const service = new BillTrackingService(http);
    await expect(service.list({ page: 0 })).rejects.toBeInstanceOf(BillTrackingError);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：幂等重放返回 idempotentReplay=true', async () => {
    const replay: FollowUpResult = {
      billNo: 'BILL-000001',
      status: 'ENDORSED',
      lastFollowUpAt: '2024-02-01T00:00:00Z',
      idempotentReplay: true,
    } as unknown as FollowUpResult;
    const http = makeHttp({ post: vi.fn(async () => replay) } as unknown as Parameters<typeof makeHttp>[0]);
    const service = new BillTrackingService(http);
    const payload = {
      billNo: 'BILL-000001',
      action: 'FOLLOW_UP' as const,
      remark: '跟进',
      idempotencyKey: 'BILL-000001:FOLLOW_UP:nonce-1',
    };
    const first = await service.submitFollowUp(payload);
    const second = await service.submitFollowUp(payload);
    expect(first.idempotentReplay).toBe(true);
    expect(second.idempotentReplay).toBe(true);
    expect(http.post).toHaveBeenCalledTimes(2);
  });
});

describe('业务规则', () => {
  it('正常路径：ENDORSED 可撤销背书、可跟进', () => {
    const row = makeRow({ status: 'ENDORSED' });
    expect(canCancelEndorsement(row)).toBe(true);
    expect(canFollowUp(row)).toBe(true);
  });

  it('参数非法：SETTLED/CANCELLED 不可跟进', () => {
    expect(canFollowUp(makeRow({ status: 'SETTLED' }))).toBe(false);
    expect(canFollowUp(makeRow({ status: 'CANCELLED' }))).toBe(false);
    expect(canCancelEndorsement(makeRow({ status: 'ISSUED' }))).toBe(false);
  });

  it('重复提交：同一票据同一动作幂等键稳定', () => {
    const row = makeRow();
    const k1 = buildIdempotencyKey(row.billNo, 'CANCEL_ENDORSEMENT', 'n1');
    const k2 = buildIdempotencyKey(row.billNo, 'CANCEL_ENDORSEMENT', 'n1');
    expect(k1).toBe(k2);
  });
});
