import { describe, expect, it, vi } from 'vitest';
import {
  CORRECTION_JOURNEY_ENDPOINT,
  CorrectionJourneyApiError,
  fetchCorrectionJourney,
  submitFollowUp,
  validateListResponse,
  validateQuery,
  type CorrectionJourneyRecord,
  type TypedHttpClient,
} from './correctionJourney.js';

function makeRecord(overrides: Partial<CorrectionJourneyRecord> = {}): CorrectionJourneyRecord {
  return {
    id: 'r-1',
    productionOrderNo: 'PO-2024-001',
    productName: '螺栓 M8',
    batchNo: 'B-001',
    plannedQty: 1000,
    actualQty: 980,
    diffQty: -20,
    diffReason: '设备停机',
    status: 'OPEN',
    owner: '张三',
    updatedAt: '2024-05-01T08:00:00Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeRecord()], total: 1 })),
    post: vi.fn(async () => ({ ok: true, id: 'fu-1' })),
    ...overrides,
  } as unknown as TypedHttpClient;
}

/**
 * 断言抛出的错误带指定业务码。
 * 注意：实现的错误码在 error.code，message 是中文描述 —— 用
 * toThrowError(/E_XXX/) 去匹配 message 会永远失败（这是本文件此前 6 个红灯的根因）。
 */
function expectCode(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (err) {
    expect((err as { code?: string }).code).toBe(code);
    return;
  }
  throw new Error(`期望抛出 ${code}，但函数没有抛错`);
}

/** 异步版：断言 Promise 以指定业务码 reject。 */
async function expectCodeAsync(p: Promise<unknown>, code: string): Promise<void> {
  try {
    await p;
  } catch (err) {
    expect((err as { code?: string }).code).toBe(code);
    return;
  }
  throw new Error(`期望 reject ${code}，但 Promise 正常返回`);
}

describe('validateQuery', () => {
  it('正常路径：默认值填充', () => {
    const q = validateQuery({});
    expect(q).toEqual({ keyword: undefined, status: 'ALL', page: 1, pageSize: 20 });
  });

  it('参数非法：page 非正整数抛错', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(CorrectionJourneyApiError);
    expectCode(() => validateQuery({ page: 1.5 }), 'E_INVALID_PAGE');
  });

  it('参数非法：status 不在枚举内抛错', () => {
    expectCode(() => validateQuery({ status: 'UNKNOWN' }), 'E_INVALID_STATUS');
  });
});

describe('validateListResponse', () => {
  it('正常路径：解析记录', () => {
    const res = validateListResponse({ items: [makeRecord()], total: 1 });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.productionOrderNo).toBe('PO-2024-001');
  });

  it('参数非法：items 非数组抛错', () => {
    expectCode(() => validateListResponse({ items: 'x', total: 0 }), 'E_INVALID_RESPONSE');
  });

  it('参数非法：记录字段缺失抛错', () => {
    const bad = { ...makeRecord(), productionOrderNo: '' };
    expectCode(() => validateListResponse({ items: [bad], total: 1 }), 'E_INVALID_RECORD');
  });
});

describe('fetchCorrectionJourney', () => {
  it('正常路径：调用真 API 端点并返回数据', async () => {
    const client = makeClient();
    const res = await fetchCorrectionJourney(client, { page: 1, pageSize: 20, status: 'ALL' });
    expect(res.total).toBe(1);
    expect(client.get).toHaveBeenCalledWith(CORRECTION_JOURNEY_ENDPOINT, {
      keyword: undefined,
      status: 'ALL',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：pageSize 超限抛错且不发起请求', async () => {
    const client = makeClient();
    await expectCodeAsync(
      fetchCorrectionJourney(client, { page: 1, pageSize: 999, status: 'ALL' }),
      'E_INVALID_PAGE_SIZE',
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交/幂等：相同查询多次调用结果一致', async () => {
    const client = makeClient();
    const q = { page: 1, pageSize: 20, status: 'OPEN' as const };
    const a = await fetchCorrectionJourney(client, q);
    const b = await fetchCorrectionJourney(client, q);
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('submitFollowUp', () => {
  it('正常路径：提交跟进返回 id', async () => {
    const client = makeClient();
    const res = await submitFollowUp(client, 'r-1', '已联系设备科');
    expect(res).toEqual({ ok: true, id: 'fu-1' });
    expect(client.post).toHaveBeenCalledWith(
      `${CORRECTION_JOURNEY_ENDPOINT}/r-1/follow-up`,
      { note: '已联系设备科' },
    );
  });

  it('参数非法：空说明抛错且不发起请求', async () => {
    const client = makeClient();
    await expectCodeAsync(submitFollowUp(client, 'r-1', '   '), 'E_INVALID_NOTE');
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同请求重复调用均成功（幂等由后端保证）', async () => {
    const client = makeClient();
    const first = await submitFollowUp(client, 'r-1', '已联系设备科');
    const second = await submitFollowUp(client, 'r-1', '已联系设备科');
    expect(first).toEqual(second);
    expect(client.post).toHaveBeenCalledTimes(2);
  });
});
