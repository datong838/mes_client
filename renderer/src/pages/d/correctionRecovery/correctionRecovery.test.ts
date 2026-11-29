import { describe, it, expect, vi } from 'vitest';
import {
  CorrectionRecoveryService,
  CorrectionRecoveryError,
  validateListQuery,
  validateId,
  ERR_INVALID_QUERY,
  ERR_INVALID_ID,
  ERR_DUPLICATE_SUBMIT,
  type ApiClient,
  type CorrectionRecoveryListResponse,
  type CorrectionRecoveryExecuteResponse,
} from './correctionRecovery.js';

function makeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 }) as unknown),
    post: vi.fn(async () => ({ id: 'x', status: 'done', updatedAt: 'now' }) as unknown),
    ...overrides,
  } as unknown as ApiClient;
}

describe('validateListQuery', () => {
  it('正常路径：合法查询原样通过', () => {
    const q = validateListQuery({ kind: 'correction', status: 'pending', page: 1, pageSize: 20 });
    expect(q).toEqual({ kind: 'correction', status: 'pending', page: 1, pageSize: 20 });
  });

  it('参数非法：kind 非法抛 E_INVALID_QUERY', () => {
    expect(() => validateListQuery({ kind: 'bad' as never })).toThrowError(CorrectionRecoveryError);
    try {
      validateListQuery({ kind: 'bad' as never });
    } catch (err) {
      expect((err as CorrectionRecoveryError).code).toBe(ERR_INVALID_QUERY);
    }
  });

  it('参数非法：pageSize 越界抛 E_INVALID_QUERY', () => {
    expect(() => validateListQuery({ pageSize: 999 })).toThrowError(CorrectionRecoveryError);
  });
});

describe('validateId', () => {
  it('正常路径：返回 trim 后的 id', () => {
    expect(validateId('  abc  ')).toBe('abc');
  });

  it('参数非法：空 id 抛 E_INVALID_ID', () => {
    try {
      validateId('   ');
      throw new Error('should not reach');
    } catch (err) {
      expect((err as CorrectionRecoveryError).code).toBe(ERR_INVALID_ID);
    }
  });

  it('参数非法：非字符串抛 E_INVALID_ID', () => {
    expect(() => validateId(123 as never)).toThrowError(CorrectionRecoveryError);
  });
});

describe('CorrectionRecoveryService.list', () => {
  it('正常路径：调用真 API 并返回列表', async () => {
    const payload: CorrectionRecoveryListResponse = {
      items: [
        {
          id: 't1',
          kind: 'correction',
          status: 'pending',
          targetId: 'g1',
          targetName: '目标一',
          reason: '数据更正',
          requestedBy: 'alice',
          requestedAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ],
      total: 1,
    } as unknown as CorrectionRecoveryListResponse;
    const get = vi.fn(async () => payload as unknown);
    const svc = new CorrectionRecoveryService(makeClient({ get } as unknown as Parameters<typeof makeClient>[0]));
    const res = await svc.list({ kind: 'correction' });
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('t1');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：非法 status 不发起请求', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0 }) as unknown);
    const svc = new CorrectionRecoveryService(makeClient({ get } as unknown as Parameters<typeof makeClient>[0]));
    await expect(svc.list({ status: 'bad' as never })).rejects.toMatchObject({
      code: ERR_INVALID_QUERY,
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交：并发 list 各自独立请求（无幂等冲突）', async () => {
    const get = vi.fn(async () => ({ items: [], total: 0 }) as unknown);
    const svc = new CorrectionRecoveryService(makeClient({ get } as unknown as Parameters<typeof makeClient>[0]));
    const [a, b] = await Promise.all([svc.list(), svc.list()]);
    expect(a.total).toBe(0);
    expect(b.total).toBe(0);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('CorrectionRecoveryService.execute', () => {
  it('正常路径：执行成功返回状态', async () => {
    const payload: CorrectionRecoveryExecuteResponse = {
      id: 't1',
      status: 'done',
      updatedAt: '2024-01-02T00:00:00Z',
    } as unknown as CorrectionRecoveryExecuteResponse;
    const post = vi.fn(async () => payload as unknown);
    const svc = new CorrectionRecoveryService(makeClient({ post } as unknown as Parameters<typeof makeClient>[0]));
    const res = await svc.execute('t1');
    expect(res.status).toBe('done');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：空 id 抛 E_INVALID_ID 且不请求', async () => {
    const post = vi.fn(async () => ({}) as unknown);
    const svc = new CorrectionRecoveryService(makeClient({ post } as unknown as Parameters<typeof makeClient>[0]));
    await expect(svc.execute('  ')).rejects.toMatchObject({ code: ERR_INVALID_ID });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：同一 id 并发执行第二次抛 E_DUPLICATE_SUBMIT', async () => {
    let resolveFirst: (v: CorrectionRecoveryExecuteResponse) => void = () => undefined;
    const first = new Promise<CorrectionRecoveryExecuteResponse>((resolve) => {
      resolveFirst = resolve;
    });
    const post = vi.fn(() => first as unknown as Promise<unknown>);
    const svc = new CorrectionRecoveryService(makeClient({ post } as unknown as Parameters<typeof makeClient>[0]));
    const p1 = svc.execute('t1');
    await expect(svc.execute('t1')).rejects.toMatchObject({ code: ERR_DUPLICATE_SUBMIT });
    resolveFirst({ id: 't1', status: 'done', updatedAt: 'now' });
    await expect(p1).resolves.toMatchObject({ id: 't1' });
    expect(post).toHaveBeenCalledTimes(1);
  });
});

describe('CorrectionRecoveryService.executeBatch', () => {
  it('正常路径：批量执行去重后逐个执行', async () => {
    const post = vi.fn(async (path: string) => {
      const id = decodeURIComponent(path.split('/').slice(-2)[0] ?? '');
      return { id, status: 'done', updatedAt: 'now' } as unknown;
    });
    const svc = new CorrectionRecoveryService(makeClient({ post } as unknown as Parameters<typeof makeClient>[0]));
    const res = await svc.executeBatch(['a', 'a', 'b']);
    expect(res.map((r) => r.id)).toEqual(['a', 'b']);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('参数非法：空列表抛 E_INVALID_ID', async () => {
    const svc = new CorrectionRecoveryService(makeClient());
    await expect(svc.executeBatch([])).rejects.toMatchObject({ code: ERR_INVALID_ID });
  });

  it('重复提交：批量中重复 id 只执行一次', async () => {
    const post = vi.fn(async () => ({ id: 'a', status: 'done', updatedAt: 'now' }) as unknown);
    const svc = new CorrectionRecoveryService(makeClient({ post } as unknown as Parameters<typeof makeClient>[0]));
    await svc.executeBatch(['a', 'a', 'a']);
    expect(post).toHaveBeenCalledTimes(1);
  });
});
