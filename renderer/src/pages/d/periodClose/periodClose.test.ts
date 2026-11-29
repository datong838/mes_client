import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  ApiError,
  makeIdempotencyKey,
  periodCloseService,
  validateClosePeriodInput,
  validateReopenPeriodInput,
  validateSubmitCorrectionInput,
  type CorrectionRecord,
  type PeriodRecord,
} from './periodClose.js';

/* ------------------------------------------------------------------ */
/* 测试替身：拦截动态 import 的 api-client 模块，返回内存版 HTTP 客户端 */
/* ------------------------------------------------------------------ */

interface FakeState {
  periods: PeriodRecord[];
  corrections: CorrectionRecord[];
  calls: Array<{ method: string; path: string; body?: unknown; headers?: Record<string, string> }>;
  seenIdempotency: Set<string>;
}

const state: FakeState = {
  periods: [],
  corrections: [],
  calls: [],
  seenIdempotency: new Set<string>(),
};

function resetState(): void {
  state.periods = [
    {
      periodId: 'P2025-01',
      period: '2025-01',
      status: 'OPEN',
      closedAt: null,
      closedBy: null,
      version: 1,
    },
    {
      periodId: 'P2024-12',
      period: '2024-12',
      status: 'CLOSED',
      closedAt: '2025-01-05T00:00:00Z',
      closedBy: 'alice',
      version: 3,
    },
  ];
  state.corrections = [];
  state.calls = [];
  state.seenIdempotency = new Set<string>();
}

function extractHeaders(init: unknown): Record<string, string> {
  if (init && typeof init === 'object' && 'headers' in init) {
    const headers = (init as { headers?: unknown }).headers;
    if (headers && typeof headers === 'object') {
      return headers as Record<string, string>;
    }
  }
  return {};
}

const fakeClient = {
  async get<T>(path: string, init?: unknown): Promise<T> {
    state.calls.push({ method: 'GET', path, headers: extractHeaders(init) });
    if (path === '/tnet/periods') {
      return { items: state.periods } as unknown as T;
    }
    const m = /^\/tnet\/periods\/([^/]+)\/corrections$/.exec(path);
    if (m) {
      const periodId = decodeURIComponent(m[1]);
      return { items: state.corrections.filter((c) => c.periodId === periodId) } as unknown as T;
    }
    throw new ApiError('PERIOD_NOT_FOUND', `未匹配路径: ${path}`, 404);
  },

  async post<T>(path: string, body?: unknown, init?: unknown): Promise<T> {
    const headers = extractHeaders(init);
    state.calls.push({ method: 'POST', path, body, headers });
    const key = headers['Idempotency-Key'];
    if (!key) {
      throw new ApiError('INVALID_ARGUMENT', '缺少 Idempotency-Key', 400);
    }
    if (state.seenIdempotency.has(key)) {
      throw new ApiError('DUPLICATE_REQUEST', '重复提交', 409);
    }
    state.seenIdempotency.add(key);

    const closeMatch = /^\/tnet\/periods\/([^/]+)\/close$/.exec(path);
    if (closeMatch) {
      const periodId = decodeURIComponent(closeMatch[1]);
      const target = state.periods.find((p) => p.periodId === periodId);
      if (!target) throw new ApiError('PERIOD_NOT_FOUND', '期间不存在', 404);
      target.status = 'CLOSED';
      target.closedAt = '2025-02-01T00:00:00Z';
      target.closedBy = String((body as { operator?: string }).operator ?? 'system');
      target.version += 1;
      return { ...target } as unknown as T;
    }

    const reopenMatch = /^\/tnet\/periods\/([^/]+)\/reopen$/.exec(path);
    if (reopenMatch) {
      const periodId = decodeURIComponent(reopenMatch[1]);
      const target = state.periods.find((p) => p.periodId === periodId);
      if (!target) throw new ApiError('PERIOD_NOT_FOUND', '期间不存在', 404);
      target.status = 'OPEN';
      target.closedAt = null;
      target.closedBy = null;
      target.version += 1;
      return { ...target } as unknown as T;
    }

    const corrMatch = /^\/tnet\/periods\/([^/]+)\/corrections$/.exec(path);
    if (corrMatch) {
      const periodId = decodeURIComponent(corrMatch[1]);
      const payload = body as { voucherNo: string; amount: number; reason: string };
      const record: CorrectionRecord = {
        correctionId: `C${state.corrections.length + 1}`,
        periodId,
        voucherNo: payload.voucherNo,
        amount: payload.amount,
        reason: payload.reason,
        status: 'PENDING',
        createdAt: '2025-02-01T00:00:00Z',
      };
      state.corrections.push(record);
      return { ...record } as unknown as T;
    }

    throw new ApiError('PERIOD_NOT_FOUND', `未匹配路径: ${path}`, 404);
  },
};

vi.mock('../../../../../shared/api-client/index.js', () => ({
  createApiClient: () => fakeClient,
}));

beforeEach(() => {
  resetState();
});

afterEach(() => {
  vi.clearAllMocks();
});

/* ------------------------------------------------------------------ */
/* 用例                                                                */
/* ------------------------------------------------------------------ */

describe('periodClose 入参校验', () => {
  it('正常路径：合法入参通过校验', () => {
    expect(() =>
      validateClosePeriodInput({ periodId: 'P2025-01', operator: 'alice', idempotencyKey: 'key-00000001' }),
    ).not.toThrow();
    expect(() =>
      validateReopenPeriodInput({
        periodId: 'P2024-12',
        operator: 'alice',
        reason: '错账更正',
        idempotencyKey: 'key-00000002',
      }),
    ).not.toThrow();
    expect(() =>
      validateSubmitCorrectionInput({
        periodId: 'P2024-12',
        voucherNo: 'V-001',
        amount: 100.5,
        reason: '补记费用',
        operator: 'alice',
        idempotencyKey: 'key-00000003',
      }),
    ).not.toThrow();
  });

  it('参数非法：空 periodId / 非法幂等键 / 零金额均被拒绝', () => {
    expect(() =>
      validateClosePeriodInput({ periodId: '', operator: 'alice', idempotencyKey: 'key-00000001' }),
    ).toThrowError(ApiError);
    expect(() =>
      validateClosePeriodInput({ periodId: 'P2025-01', operator: 'alice', idempotencyKey: 'bad key!' }),
    ).toThrowError(/idempotencyKey/);
    expect(() =>
      validateSubmitCorrectionInput({
        periodId: 'P2024-12',
        voucherNo: 'V-001',
        amount: 0,
        reason: '补记费用',
        operator: 'alice',
        idempotencyKey: 'key-00000003',
      }),
    ).toThrowError(/amount/);
  });

  it('重复提交：相同幂等键第二次请求返回 DUPLICATE_REQUEST', async () => {
    const input = {
      periodId: 'P2025-01',
      operator: 'alice',
      idempotencyKey: 'dup-key-0001',
    };
    const first = await periodCloseService.closePeriod(input);
    expect(first.status).toBe('CLOSED');

    // 重置期间状态以绕过业务前置校验，直接验证幂等层
    state.periods[0].status = 'OPEN';
    await expect(periodCloseService.closePeriod(input)).rejects.toMatchObject({
      code: 'DUPLICATE_REQUEST',
    });
  });
});

describe('periodCloseService 业务编排', () => {
  it('正常路径：结账 OPEN 期间并刷新为 CLOSED', async () => {
    const overview = await periodCloseService.loadOverview();
    expect(overview.periods[0].period).toBe('2025-01');

    const result = await periodCloseService.closePeriod({
      periodId: 'P2025-01',
      operator: 'alice',
      idempotencyKey: makeIdempotencyKey('close-P2025-01-1'),
    });
    expect(result.status).toBe('CLOSED');
    expect(result.closedBy).toBe('alice');

    const after = await periodCloseService.loadOverview();
    expect(after.periods.find((p) => p.periodId === 'P2025-01')?.status).toBe('CLOSED');
  });

  it('参数非法：不存在的期间返回 PERIOD_NOT_FOUND', async () => {
    await expect(
      periodCloseService.closePeriod({
        periodId: 'P-NOT-EXIST',
        operator: 'alice',
        idempotencyKey: 'key-00000009',
      }),
    ).rejects.toMatchObject({ code: 'PERIOD_NOT_FOUND' });
  });

  it('重复提交：受控更正相同幂等键第二次被拒绝', async () => {
    const input = {
      periodId: 'P2024-12',
      voucherNo: 'V-100',
      amount: 88.8,
      reason: '补记折旧',
      operator: 'alice',
      idempotencyKey: 'corr-dup-0001',
    };
    const first = await periodCloseService.submitCorrection(input);
    expect(first.status).toBe('PENDING');

    await expect(periodCloseService.submitCorrection(input)).rejects.toMatchObject({
      code: 'DUPLICATE_REQUEST',
    });
  });

  it('状态冲突：对已结账期间再次结账被拒绝', async () => {
    await expect(
      periodCloseService.closePeriod({
        periodId: 'P2024-12',
        operator: 'alice',
        idempotencyKey: 'key-00000010',
      }),
    ).rejects.toMatchObject({ code: 'PERIOD_STATE_CONFLICT' });
  });
});
