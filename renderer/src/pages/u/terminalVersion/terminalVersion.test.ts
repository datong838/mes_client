import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createIdempotentUpgrade,
  createTerminalVersionHandler,
  createTerminalVersionRepo,
  createTerminalVersionService,
  normalizeQuery,
  validateUpgradePayload,
  type HttpClient,
  type TerminalVersionPage,
  type TerminalVersionRecord,
} from './terminalVersion.js';

function makeRecord(overrides: Partial<TerminalVersionRecord> = {}): TerminalVersionRecord {
  return {
    id: 'r1',
    terminalId: 'T-001',
    version: '1.0.0',
    status: 'online',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  // 注意：不能断言到 HttpClient['get'] —— 它是**泛型方法类型** `<T>(...)=>Promise<T>`，
  // TS 拒绝对泛型函数类型做 as 断言（结果会退化成 unknown）。改成对整个对象断言。
  return {
    get: vi.fn(async () => ({
      items: [makeRecord()],
      total: 1,
      page: 1,
      pageSize: 10,
    })),
    post: vi.fn(async () => makeRecord({ version: '1.2.3' })),
    ...overrides,
  } as unknown as HttpClient;
}

function makeHandler(http: HttpClient) {
  return createTerminalVersionHandler(createTerminalVersionService(createTerminalVersionRepo(http)));
}

describe('terminalVersion handler/service/repo', () => {
  it('正常路径：加载分页数据并透传查询参数', async () => {
    const http = makeHttp();
    const handler = makeHandler(http);
    const result: TerminalVersionPage = await handler.load({ keyword: ' T-001 ', page: 2, pageSize: 10 });

    expect(result.total).toBe(1);
    expect(result.items[0]?.terminalId).toBe('T-001');
    expect(http.get).toHaveBeenCalledTimes(1);
    expect(http.get).toHaveBeenCalledWith('/list', { keyword: 'T-001', page: 2, pageSize: 10 });
  });

  it('参数非法：page/pageSize/keyword 校验抛 INVALID_ARGUMENT', async () => {
    expect(() => normalizeQuery({ page: 0 })).toThrowError(ApiError);
    expect(() => normalizeQuery({ pageSize: 0 })).toThrowError(ApiError);
    expect(() => normalizeQuery({ pageSize: 101 })).toThrowError(ApiError);
    expect(() => normalizeQuery({ keyword: 'x'.repeat(65) })).toThrowError(ApiError);

    const http = makeHttp();
    const handler = makeHandler(http);
    await expect(handler.load({ page: -1 })).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('参数非法：升级入参校验（空 terminalId / 非法版本号）', async () => {
    expect(() => validateUpgradePayload({ terminalId: '', targetVersion: '1.0.0' })).toThrowError(ApiError);
    expect(() => validateUpgradePayload({ terminalId: 'T 001', targetVersion: '1.0.0' })).toThrowError(ApiError);
    expect(() => validateUpgradePayload({ terminalId: 'T-001', targetVersion: 'v1' })).toThrowError(ApiError);

    const http = makeHttp();
    const handler = makeHandler(http);
    await expect(handler.upgrade({ terminalId: 'T-001', targetVersion: 'abc' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一 terminalId+targetVersion 并发只发一次请求', async () => {
    let resolvePost: ((value: TerminalVersionRecord) => void) | undefined;
    const post = vi.fn(
      () =>
        new Promise<TerminalVersionRecord>((resolve) => {
          resolvePost = resolve;
        }),
    );
    const http = makeHttp({ post: post as unknown as HttpClient['post'] });
    const handler = makeHandler(http);
    const upgrade = createIdempotentUpgrade(handler);

    const p1 = upgrade({ terminalId: 'T-001', targetVersion: '1.2.3' });
    const p2 = upgrade({ terminalId: 'T-001', targetVersion: '1.2.3' });
    expect(post).toHaveBeenCalledTimes(1);

    resolvePost?.(makeRecord({ version: '1.2.3' }));
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.version).toBe('1.2.3');
    expect(r2.version).toBe('1.2.3');
    expect(post).toHaveBeenCalledTimes(1);

    // 完成后再次提交会重新发起请求（幂等窗口仅覆盖并发/进行中）
    const p3 = upgrade({ terminalId: 'T-001', targetVersion: '1.2.3' });
    expect(post).toHaveBeenCalledTimes(2);
    resolvePost?.(makeRecord({ version: '1.2.3' }));
    await p3;
  });

  it('错误映射：网络异常转为 NETWORK_ERROR', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw new ApiError('NETWORK_ERROR', 'boom');
      }) as unknown as HttpClient['get'],
    });
    const handler = makeHandler(http);
    await expect(handler.load({})).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
