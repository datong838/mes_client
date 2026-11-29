import { describe, expect, it } from 'vitest';
import {
  IMPROVEMENT_PRIORITIES,
  IMPROVEMENT_STATUSES,
  createHandler,
  createHttpRepo,
  createRequestId,
  parseCreateInput,
  parseListQuery,
} from './improvementCases.js';
import type { FetchLike, FetchResponseLike } from './improvementCases.js';

interface FakeCall {
  url: string;
  init: { method?: string; headers?: Record<string, string>; body?: string } | undefined;
}

interface FakeFetch {
  fetchImpl: FetchLike;
  calls: FakeCall[];
}

function createFakeFetch(
  responder: (call: FakeCall) => FetchResponseLike | Promise<FetchResponseLike>,
): FakeFetch {
  const calls: FakeCall[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    const call: FakeCall = { url, init };
    calls.push(call);
    return responder(call);
  };
  return { fetchImpl, calls };
}

function jsonResponse(status: number, payload: unknown): FetchResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

const BASE_URL = '/api/tnet';

const SAMPLE_CASE = {
  id: 'IC-1001',
  requestId: 'req-normal',
  title: '打通跨部门工单流转',
  fromDept: '生产部',
  toDept: '质量部',
  owner: '张三',
  status: 'in_progress',
  priority: 'high',
  dueDate: '2024-12-31',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-02T00:00:00.000Z',
};

describe('T-N-improvementCases 跨部门改进事项', () => {
  it('正常路径：列表查询经类型化 HTTP 客户端请求真实 API 并映射响应', async () => {
    const { fetchImpl, calls } = createFakeFetch(() =>
      jsonResponse(200, { items: [SAMPLE_CASE], total: 1 }),
    );
    const handler = createHandler(createHttpRepo(fetchImpl, BASE_URL));

    const result = await handler.list({ page: 1, pageSize: 10, status: 'in_progress', keyword: '工单' });

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error.message);
    expect(result.value.total).toBe(1);
    expect(result.value.items).toHaveLength(1);
    const first = result.value.items[0];
    expect(first?.id).toBe('IC-1001');
    expect(first?.status).toBe('in_progress');
    expect(first?.priority).toBe('high');
    expect(first?.fromDept).toBe('生产部');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.init?.method).toBe('GET');
    expect(calls[0]?.url).toBe(
      '/api/tnet/improvement-cases?page=1&pageSize=10&status=in_progress&keyword=%E5%B7%A5%E5%8D%95',
    );

    const requestId = createRequestId();
    expect(requestId.length).toBeGreaterThan(0);
    expect(createRequestId()).not.toBe(requestId);
  });

  it('参数非法：查询与提交入参校验失败返回 E_INVALID_ARGUMENT 且不发起请求', async () => {
    const { fetchImpl, calls } = createFakeFetch(() => jsonResponse(200, { items: [], total: 0 }));
    const handler = createHandler(createHttpRepo(fetchImpl, BASE_URL));

    const badQuery = await handler.list({ page: 0, pageSize: 500, status: 'unknown' });
    expect(badQuery.ok).toBe(false);
    if (!badQuery.ok) {
      expect(badQuery.error.code).toBe('E_INVALID_ARGUMENT');
      expect(badQuery.error.details?.length).toBeGreaterThanOrEqual(3);
    }

    const directQuery = parseListQuery({ page: 'abc', pageSize: 10 });
    expect(directQuery.ok).toBe(false);
    if (!directQuery.ok) expect(directQuery.error.code).toBe('E_INVALID_ARGUMENT');

    const badSubmit = await handler.submit({
      requestId: '',
      title: '',
      fromDept: '生产部',
      toDept: '生产部',
      priority: 'urgent',
      dueDate: '2024/01/01',
    });
    expect(badSubmit.ok).toBe(false);
    if (!badSubmit.ok) {
      expect(badSubmit.error.code).toBe('E_INVALID_ARGUMENT');
      expect(badSubmit.error.details?.length).toBeGreaterThanOrEqual(4);
    }

    const goodSubmit = parseCreateInput({
      requestId: 'req-1',
      title: '跨部门协同改善',
      fromDept: '生产部',
      toDept: '质量部',
    });
    expect(goodSubmit.ok).toBe(true);
    if (goodSubmit.ok) {
      expect(goodSubmit.value.priority).toBe('medium');
      expect(goodSubmit.value.owner).toBe('');
      expect(goodSubmit.value.dueDate).toBe('');
    }

    expect(IMPROVEMENT_STATUSES).toContain('open');
    expect(IMPROVEMENT_PRIORITIES).toContain('high');
    expect(calls).toHaveLength(0);
  });

  it('重复提交：相同 requestId 并发与串行提交仅发送一次创建请求', async () => {
    let createCalls = 0;
    const { fetchImpl, calls } = createFakeFetch((call) => {
      if (call.init?.method === 'POST') {
        createCalls += 1;
        return jsonResponse(201, {
          id: 'IC-2001',
          requestId: 'req-dup',
          title: '统一供应商准入标准',
          fromDept: '采购部',
          toDept: '质量部',
          owner: '李四',
          status: 'open',
          priority: 'medium',
          dueDate: '',
          createdAt: '2024-02-01T00:00:00.000Z',
          updatedAt: '2024-02-01T00:00:00.000Z',
        });
      }
      return jsonResponse(200, { items: [], total: 0 });
    });
    const handler = createHandler(createHttpRepo(fetchImpl, BASE_URL));
    const payload = {
      requestId: 'req-dup',
      title: '统一供应商准入标准',
      fromDept: '采购部',
      toDept: '质量部',
      owner: '李四',
      priority: 'medium',
      dueDate: '',
    };

    const [first, second] = await Promise.all([handler.submit(payload), handler.submit(payload)]);
    const third = await handler.submit(payload);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third.ok).toBe(true);
    if (first.ok && second.ok && third.ok) {
      expect(first.value.id).toBe('IC-2001');
      expect(second.value.id).toBe('IC-2001');
      expect(third.value.id).toBe('IC-2001');
    }
    expect(createCalls).toBe(1);

    const posts = calls.filter((call) => call.init?.method === 'POST');
    expect(posts).toHaveLength(1);
    const body = posts[0]?.init?.body;
    expect(typeof body).toBe('string');
    if (typeof body === 'string') {
      const parsed = JSON.parse(body) as Record<string, unknown>;
      expect(parsed.requestId).toBe('req-dup');
      expect(parsed.fromDept).toBe('采购部');
    }
  });

  it('传输异常：网络失败与非法响应分别映射为 E_NETWORK / E_BAD_RESPONSE', async () => {
    const networkFetch: FetchLike = async () => {
      throw new Error('socket hang up');
    };
    const networkHandler = createHandler(createHttpRepo(networkFetch, BASE_URL));
    const networkResult = await networkHandler.list({ page: 1, pageSize: 10 });
    expect(networkResult.ok).toBe(false);
    if (!networkResult.ok) expect(networkResult.error.code).toBe('E_NETWORK');

    const brokenFetch: FetchLike = async () => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error('bad json');
      },
    });
    const brokenHandler = createHandler(createHttpRepo(brokenFetch, BASE_URL));
    const brokenResult = await brokenHandler.submit({
      requestId: 'req-bad',
      title: '跨部门安全巡检联动',
      fromDept: '安全部',
      toDept: '生产部',
      priority: 'high',
    });
    expect(brokenResult.ok).toBe(false);
    if (!brokenResult.ok) expect(brokenResult.error.code).toBe('E_BAD_RESPONSE');

    const serverFetch: FetchLike = async () => ({ ok: false, status: 503, json: async () => ({}) });
    const serverHandler = createHandler(createHttpRepo(serverFetch, BASE_URL));
    const serverResult = await serverHandler.list({ page: 1, pageSize: 10 });
    expect(serverResult.ok).toBe(false);
    if (!serverResult.ok) expect(serverResult.error.code).toBe('E_SERVER');
  });
});
