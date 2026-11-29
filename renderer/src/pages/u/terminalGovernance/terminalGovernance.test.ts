import { describe, expect, it, vi } from 'vitest';
import {
  createTerminalGovernanceService,
  ErrorCodes,
  SubmitGuard,
  TerminalGovernanceError,
  validateQuery,
  validateUpdatePayload,
  type HttpClient,
  type TerminalGovernanceResponse,
  type TerminalRecord,
} from './terminalGovernance.js';

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 }) as TerminalGovernanceResponse),
    post: vi.fn(async () => ({
      id: 't-1',
      name: 'Terminal 1',
      status: 'online',
      source: 'web',
      lastSeenAt: '2024-01-01T00:00:00Z',
      notifyChannels: ['email'],
    }) as TerminalRecord),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateQuery', () => {
  it('正常路径：合法查询被规范化', () => {
    const q = validateQuery({ keyword: '  abc  ', status: 'online', source: 'web' });
    expect(q).toEqual({ keyword: 'abc', status: 'online', source: 'web' });
  });

  it('参数非法：非法 status 抛错', () => {
    expect(() => validateQuery({ status: 'bogus' as never })).toThrowError(TerminalGovernanceError);
    try {
      validateQuery({ status: 'bogus' as never });
    } catch (err) {
      expect((err as TerminalGovernanceError).code).toBe(ErrorCodes.INVALID_QUERY);
    }
  });

  it('参数非法：keyword 超长抛错', () => {
    expect(() => validateQuery({ keyword: 'x'.repeat(65) })).toThrowError(TerminalGovernanceError);
  });
});

describe('validateUpdatePayload', () => {
  it('正常路径：合法 payload 去重返回', () => {
    const p = validateUpdatePayload({ terminalId: ' t-1 ', channels: ['email', 'sms'] });
    expect(p).toEqual({ terminalId: 't-1', channels: ['email', 'sms'] });
  });

  it('参数非法：terminalId 为空抛错', () => {
    expect(() => validateUpdatePayload({ terminalId: '  ', channels: [] })).toThrowError(
      TerminalGovernanceError,
    );
  });

  it('参数非法：重复渠道抛错', () => {
    try {
      validateUpdatePayload({ terminalId: 't-1', channels: ['email', 'email'] });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(TerminalGovernanceError);
      expect((err as TerminalGovernanceError).code).toBe(ErrorCodes.INVALID_PAYLOAD);
    }
  });
});

describe('createTerminalGovernanceService', () => {
  it('正常路径：list 调用真 API 并返回数据', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({
        items: [
          {
            id: 't-1',
            name: 'Terminal 1',
            status: 'online',
            source: 'web',
            lastSeenAt: '2024-01-01T00:00:00Z',
            notifyChannels: ['email'],
          },
        ],
        total: 1,
      }) as TerminalGovernanceResponse),
    });
    const svc = createTerminalGovernanceService(http);
    const res = await svc.list({ keyword: 'Terminal', status: 'online', source: 'web' });
    expect(res.total).toBe(1);
    expect(http.get).toHaveBeenCalledWith('/api/tnet/terminal-governance/terminals', {
      keyword: 'Terminal',
      status: 'online',
      source: 'web',
    });
  });

  it('参数非法：list 非法查询不发起请求', async () => {
    const http = makeHttp();
    const svc = createTerminalGovernanceService(http);
    await expect(svc.list({ status: 'bad' as never })).rejects.toBeInstanceOf(
      TerminalGovernanceError,
    );
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：updateNotify 幂等守卫拦截并发重复', async () => {
    let resolvePost: ((v: TerminalRecord) => void) | undefined;
    const post = vi.fn(
      () =>
        new Promise<TerminalRecord>((resolve) => {
          resolvePost = resolve;
        }),
    );
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const svc = createTerminalGovernanceService(http);
    const guard = new SubmitGuard();
    const payload = { terminalId: 't-1', channels: ['email' as const] };

    const first = guard.run('t-1:email', () => svc.updateNotify(payload));
    await expect(guard.run('t-1:email', () => svc.updateNotify(payload))).rejects.toMatchObject({
      code: ErrorCodes.DUPLICATE_SUBMIT,
    });
    expect(guard.isInflight('t-1:email')).toBe(true);
    resolvePost?.({
      id: 't-1',
      name: 'Terminal 1',
      status: 'online',
      source: 'web',
      lastSeenAt: '2024-01-01T00:00:00Z',
      notifyChannels: ['email'],
    });
    await expect(first).resolves.toMatchObject({ id: 't-1' });
    expect(guard.isInflight('t-1:email')).toBe(false);
    expect(post).toHaveBeenCalledTimes(1);
  });
});
