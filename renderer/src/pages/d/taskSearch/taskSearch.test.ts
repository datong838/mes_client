import { describe, it, expect, vi } from 'vitest';
import {
  validateSearchQuery,
  searchWorkspacesAndTasks,
  runSearch,
  type HttpClientLike,
  type SearchQuery,
  type SearchResult,
} from './taskSearch.js';

function makeClient(payload: unknown): HttpClientLike {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClientLike;
}

const samplePayload: SearchResult = {
  workspaces: [{ id: 'w1', name: 'Alpha', owner: 'alice', updatedAt: '2024-01-01' }],
  tasks: [
    { id: 't1', title: 'Fix bug', workspaceId: 'w1', status: 'doing', updatedAt: '2024-01-02' },
  ],
};

describe('validateSearchQuery', () => {
  it('正常路径：合法入参返回规范化查询', () => {
    const out = validateSearchQuery({ keyword: '  alpha  ', scope: 'task', limit: 10 });
    expect(out).toEqual({ keyword: 'alpha', scope: 'task', limit: 10 });
  });

  it('参数非法：空关键字返回 E_EMPTY_KEYWORD', () => {
    const out = validateSearchQuery({ keyword: '   ' });
    expect(out).toEqual({ ok: false, error: { code: 'E_EMPTY_KEYWORD', message: expect.any(String) } });
  });

  it('参数非法：limit 越界返回 E_INVALID_LIMIT', () => {
    const out = validateSearchQuery({ keyword: 'a', limit: 0 });
    expect(out).toEqual({ ok: false, error: { code: 'E_INVALID_LIMIT', message: expect.any(String) } });
  });

  it('参数非法：scope 非法返回 E_INVALID_SCOPE', () => {
    const out = validateSearchQuery({ keyword: 'a', scope: 'bad' as SearchQuery['scope'] });
    expect(out).toEqual({ ok: false, error: { code: 'E_INVALID_SCOPE', message: expect.any(String) } });
  });
});

describe('searchWorkspacesAndTasks', () => {
  it('正常路径：解析真实响应结构', async () => {
    const client = makeClient(samplePayload);
    const out = await searchWorkspacesAndTasks({ keyword: 'alpha', scope: 'all', limit: 20 }, client);
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.data.workspaces).toHaveLength(1);
      expect(out.data.tasks[0]?.title).toBe('Fix bug');
    }
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：响应格式非法返回 E_BAD_RESPONSE', async () => {
    const client = makeClient('not-an-object');
    const out = await searchWorkspacesAndTasks({ keyword: 'x', scope: 'all', limit: 5 }, client);
    expect(out).toEqual({ ok: false, error: { code: 'E_BAD_RESPONSE', message: expect.any(String) } });
  });

  it('重复提交（幂等）：相同查询多次调用结果一致', async () => {
    const client = makeClient(samplePayload);
    const q: SearchQuery = { keyword: 'alpha', scope: 'all', limit: 20 };
    const first = await searchWorkspacesAndTasks(q, client);
    const second = await searchWorkspacesAndTasks(q, client);
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('runSearch', () => {
  it('正常路径：校验通过后调用 service', async () => {
    const client = makeClient(samplePayload);
    const out = await runSearch({ keyword: 'alpha' }, client);
    expect(out.ok).toBe(true);
  });

  it('参数非法：空关键字不触发网络请求', async () => {
    const client = makeClient(samplePayload);
    const out = await runSearch({ keyword: '' }, client);
    expect(out).toEqual({ ok: false, error: { code: 'E_EMPTY_KEYWORD', message: expect.any(String) } });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参两次结果一致', async () => {
    const client = makeClient(samplePayload);
    const a = await runSearch({ keyword: 'alpha', scope: 'workspace', limit: 10 }, client);
    const b = await runSearch({ keyword: 'alpha', scope: 'workspace', limit: 10 }, client);
    expect(a).toEqual(b);
  });

  it('网络异常：返回 E_NETWORK', async () => {
    const client: HttpClientLike = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    const out = await runSearch({ keyword: 'alpha' }, client);
    expect(out).toEqual({ ok: false, error: { code: 'E_NETWORK', message: 'boom' } });
  });
});
