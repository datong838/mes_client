import { describe, it, expect, vi } from 'vitest';
import {
  ErrorCodes,
  validateReopenInput,
  createPeriodReopenHandler,
  createPeriodReopenService,
  type PeriodReopenRepo,
  type PeriodReopenRecord,
  type ReopenPeriodInput,
} from './periodReopen.js';

function makeRecord(input: ReopenPeriodInput): PeriodReopenRecord {
  return {
    id: `rec-${input.periodCode}`,
    periodCode: input.periodCode,
    periodName: `${input.periodCode} 期间`,
    reopenedBy: input.operator,
    reopenedAt: '2024-06-01T00:00:00.000Z',
    reason: input.reason,
    status: 'REOPENED',
  };
}

function makeRepo(overrides: Partial<PeriodReopenRepo> = {}): PeriodReopenRepo {
  return {
    listHistory: vi.fn(async () => []),
    reopenPeriod: vi.fn(async (input: ReopenPeriodInput) => makeRecord(input)),
    ...overrides,
  };
}

function makeHandler(repo: PeriodReopenRepo) {
  return createPeriodReopenHandler(createPeriodReopenService(repo));
}

describe('validateReopenInput', () => {
  it('正常路径：合法入参通过校验并 trim', () => {
    const res = validateReopenInput({
      periodCode: ' 2024-06 ',
      reason: ' 月末调整 ',
      operator: ' alice ',
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ periodCode: '2024-06', reason: '月末调整', operator: 'alice' });
    }
  });

  it('参数非法：期间编码格式错误返回 INVALID_INPUT', () => {
    const res = validateReopenInput({ periodCode: '2024/06', reason: 'x', operator: 'alice' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_INPUT);
    }
  });

  it('参数非法：原因为空返回 INVALID_INPUT', () => {
    const res = validateReopenInput({ periodCode: '2024-06', reason: '   ', operator: 'alice' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_INPUT);
    }
  });
});

describe('PeriodReopenHandler.submit', () => {
  it('正常路径：提交重开成功并调用 repo', async () => {
    const repo = makeRepo();
    const handler = makeHandler(repo);
    const res = await handler.submit({ periodCode: '2024-06', reason: '调整', operator: 'alice' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.periodCode).toBe('2024-06');
      expect(res.data.status).toBe('REOPENED');
    }
    expect(repo.reopenPeriod).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 repo 并返回 INVALID_INPUT', async () => {
    const repo = makeRepo();
    const handler = makeHandler(repo);
    const res = await handler.submit({ periodCode: '', reason: '调整', operator: 'alice' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_INPUT);
    }
    expect(repo.reopenPeriod).not.toHaveBeenCalled();
  });

  it('重复提交：并发相同请求返回 DUPLICATE_SUBMIT', async () => {
    let resolveFirst: (r: PeriodReopenRecord) => void = () => undefined;
    const pending = new Promise<PeriodReopenRecord>((resolve) => {
      resolveFirst = resolve;
    });
    const repo = makeRepo({
      reopenPeriod: vi.fn(() => pending),
    });
    const handler = makeHandler(repo);

    const first = handler.submit({ periodCode: '2024-06', reason: '调整', operator: 'alice' });
    const second = await handler.submit({
      periodCode: '2024-06',
      reason: '调整',
      operator: 'alice',
    });

    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe(ErrorCodes.DUPLICATE_SUBMIT);
    }

    resolveFirst(makeRecord({ periodCode: '2024-06', reason: '调整', operator: 'alice' }));
    const firstRes = await first;
    expect(firstRes.ok).toBe(true);
    expect(repo.reopenPeriod).toHaveBeenCalledTimes(1);
  });
});

describe('PeriodReopenHandler.history', () => {
  it('正常路径：返回历史记录列表', async () => {
    const record = makeRecord({ periodCode: '2024-05', reason: 'x', operator: 'bob' });
    const repo = makeRepo({ listHistory: vi.fn(async () => [record]) });
    const handler = makeHandler(repo);
    const res = await handler.history();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0]?.periodCode).toBe('2024-05');
    }
  });

  it('参数非法/异常：repo 抛错时返回错误码', async () => {
    const repo = makeRepo({
      listHistory: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const handler = makeHandler(repo);
    const res = await handler.history();
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.NETWORK);
    }
  });

  it('重复提交：连续两次 history 均正常返回（幂等读取）', async () => {
    const repo = makeRepo({ listHistory: vi.fn(async () => []) });
    const handler = makeHandler(repo);
    const a = await handler.history();
    const b = await handler.history();
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(repo.listHistory).toHaveBeenCalledTimes(2);
  });
});
