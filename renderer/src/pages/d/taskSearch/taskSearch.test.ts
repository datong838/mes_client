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

/**
 * 2026-12-05：原样用的是「工作区 / 任务」形状，但真实接口 `page/taskSearch` 返回
 * `{items:[{id,domain,title,subtitle,updatedAt}], total, workspaces, note}`（扁平、跨三类）。
 * 旧断言把不存在的模型写成了契约，页面因此常年「共 0 条结果」。这里改用真实形状。
 */
const samplePayload = {
  items: [
    { id: 'order:2024070001', domain: 'order', title: '订单 2024070001', subtitle: 'KH001', updatedAt: '' },
    { id: 'material:060277', domain: 'material', title: '物料 060277', subtitle: '模具档案卡', updatedAt: '' },
  ],
  total: 2,
  workspaces: [{ id: 'main', name: '主工作区', owner: 'system', updatedAt: '' }],
  note: '跨域搜索：订单 / 采购单 / 物料，各取前 10',
} as unknown as SearchResult;

/** 旧形状兼容用例：任务数组仍能被解析成命中行 */
const legacyPayload = {
  workspaces: [{ id: 'w1', name: 'Alpha', owner: 'alice', updatedAt: '2024-01-01' }],
  tasks: [{ id: 't1', title: 'Fix bug', workspaceId: 'w1', status: 'doing', updatedAt: '2024-01-02' }],
} as unknown as SearchResult;

describe('validateSearchQuery', () => {
  it('正常路径：合法入参返回规范化查询', () => {
    const out = validateSearchQuery({ keyword: '  alpha  ', scope: 'material', limit: 10 });
    expect(out).toEqual({ keyword: 'alpha', scope: 'material', limit: 10 });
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
  it('正常路径：解析真实响应结构（items 扁平跨域）', async () => {
    const client = makeClient(samplePayload);
    const out = await searchWorkspacesAndTasks({ keyword: 'alpha', scope: 'all', limit: 20 }, client);
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.data.hits).toHaveLength(2);
      expect(out.data.hits[0]?.domainLabel).toBe('订单');
      expect(out.data.hits[1]?.subtitle).toBe('模具档案卡');
      expect(out.data.total).toBe(2);
      expect(out.data.note).toContain('各取前 10');
    }
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('兼容旧形状：workspaces / tasks 仍可解析成命中行', async () => {
    const client = makeClient(legacyPayload);
    const out = await searchWorkspacesAndTasks({ keyword: 'alpha', scope: 'all', limit: 20 }, client);
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.data.workspaces).toHaveLength(1);
      expect(out.data.hits[0]?.domain).toBe('task');
      expect(out.data.tasks[0]?.title).toBe('Fix bug');
    }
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
    const a = await runSearch({ keyword: 'alpha', scope: 'order', limit: 10 }, client);
    const b = await runSearch({ keyword: 'alpha', scope: 'order', limit: 10 }, client);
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
