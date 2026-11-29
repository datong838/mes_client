import { describe, expect, it, vi } from 'vitest';
import {
  ALLOWED_STATUSES,
  API_BASE,
  DesignStatesError,
  ErrorCodes,
  buildIdempotencyKey,
  createDesignStatesRepo,
  initialState,
  isTerminalStatus,
  reducer,
  validateCreateInput,
  type DesignState,
  type HttpClient,
  type ViewState,
} from './designStates.js';

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 })),
    post: vi.fn(async () => ({
      id: 'ds-1',
      name: '默认',
      status: 'draft',
      updatedAt: '2024-01-01T00:00:00.000Z',
      revision: 1,
    })),
    ...overrides,
  } as unknown as HttpClient;
}

const sample: DesignState = {
  id: 'ds-1',
  name: '登录页设计',
  status: 'draft',
  updatedAt: '2024-01-01T00:00:00.000Z',
  revision: 1,
} as unknown as DesignState;

describe('validateCreateInput', () => {
  it('正常路径：合法输入被规范化', () => {
    const out = validateCreateInput({ name: '  登录页设计  ', status: 'in_review' });
    expect(out).toEqual({ name: '登录页设计', status: 'in_review' });
  });

  it('参数非法：空名称抛 INVALID_NAME', () => {
    expect(() => validateCreateInput({ name: '   ', status: 'draft' })).toThrowError(
      DesignStatesError,
    );
    try {
      validateCreateInput({ name: '', status: 'draft' });
    } catch (err) {
      expect((err as DesignStatesError).code).toBe(ErrorCodes.INVALID_NAME);
      expect((err as DesignStatesError).status).toBe(400);
    }
  });

  it('参数非法：非法状态抛 INVALID_STATUS', () => {
    try {
      validateCreateInput({ name: 'x', status: 'unknown' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(DesignStatesError);
      expect((err as DesignStatesError).code).toBe(ErrorCodes.INVALID_STATUS);
    }
  });

  it('重复提交：相同输入生成相同幂等键', () => {
    const a = validateCreateInput({ name: '登录页设计', status: 'draft' });
    const b = validateCreateInput({ name: '登录页设计', status: 'draft' });
    expect(buildIdempotencyKey(a.name, a.status)).toBe(buildIdempotencyKey(b.name, b.status));
  });
});

describe('createDesignStatesRepo', () => {
  it('正常路径：list 走真 API 路径', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({ items: [sample], total: 1 })),
    });
    const repo = createDesignStatesRepo(http);
    const res = await repo.list();
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('ds-1');
    expect(http.get).toHaveBeenCalledWith(API_BASE);
  });

  it('参数非法：响应格式非法抛 UNKNOWN', async () => {
    const http = makeHttp({ get: vi.fn(async () => ({}) as never) });
    const repo = createDesignStatesRepo(http);
    await expect(repo.list()).rejects.toMatchObject({ code: ErrorCodes.UNKNOWN });
  });

  it('重复提交：create 携带 Idempotency-Key 且 409 映射为 CONFLICT', async () => {
    const post = vi.fn(async () => {
      throw { status: 409, message: 'duplicate' };
    });
    const http = makeHttp({ post: post as unknown as HttpClient['post'] });
    const repo = createDesignStatesRepo(http);
    const input = validateCreateInput({ name: '登录页设计', status: 'draft' });
    const key = buildIdempotencyKey(input.name, input.status);
    await expect(repo.create(input, key)).rejects.toMatchObject({ code: ErrorCodes.CONFLICT });
    expect(post).toHaveBeenCalledWith(API_BASE, input, { 'Idempotency-Key': key });
  });
});

describe('reducer', () => {
  it('正常路径：加载成功写入列表', () => {
    const loading = reducer(initialState, { type: 'load_start' });
    expect(loading.loading).toBe(true);
    const done = reducer(loading, { type: 'load_success', items: [sample] });
    expect(done.loading).toBe(false);
    expect(done.items).toHaveLength(1);
  });

  it('参数非法：加载失败写入错误信息', () => {
    const failed = reducer(initialState, { type: 'load_error', message: 'boom' });
    expect(failed.error).toBe('boom');
    expect(failed.loading).toBe(false);
  });

  it('重复提交：提交成功去重后置顶且给出提示', () => {
    const base: ViewState = { ...initialState, items: [sample] };
    const submitting = reducer(base, { type: 'submit_start' });
    expect(submitting.submitting).toBe(true);
    const created: DesignState = { ...sample, id: 'ds-2', name: '新设计' };
    const done = reducer(submitting, { type: 'submit_success', item: created });
    expect(done.items[0]?.id).toBe('ds-2');
    expect(done.notice).toContain('新设计');
    expect(done.submitting).toBe(false);
  });
});

describe('业务常量与规则', () => {
  it('正常路径：状态枚举完整', () => {
    expect(ALLOWED_STATUSES).toContain('approved');
    expect(ALLOWED_STATUSES).toHaveLength(5);
  });

  it('参数非法：终态判断只对 archived 为真', () => {
    expect(isTerminalStatus('archived')).toBe(true);
    expect(isTerminalStatus('draft')).toBe(false);
  });

  it('重复提交：幂等键大小写归一', () => {
    expect(buildIdempotencyKey('Login', 'draft')).toBe(buildIdempotencyKey('login', 'draft'));
  });
});
