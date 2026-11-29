import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCode,
  createComplaintMeasureHandler,
  createComplaintMeasureRepo,
  createComplaintMeasureService,
  validateCreateInput,
  validateListQuery,
  type ComplaintMeasure,
  type ComplaintMeasureListResult,
  type CreateComplaintMeasureInput,
  type HttpClient,
} from './complaintMeasures.js';

function makeItem(overrides: Partial<ComplaintMeasure> = {}): ComplaintMeasure {
  return {
    id: 'cm-1',
    complaintId: 'c-1',
    customerName: '客户A',
    issue: '交付延迟',
    measure: '增加产线排程',
    owner: '张三',
    status: 'in_progress',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
    ...overrides,
  };
}

function makeInput(overrides: Partial<CreateComplaintMeasureInput> = {}): CreateComplaintMeasureInput {
  return {
    complaintId: 'c-1',
    customerName: '客户A',
    issue: '交付延迟',
    measure: '增加产线排程',
    owner: '张三',
    status: 'open',
    requestId: 'req-1',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1, page: 1, pageSize: 50 }) as ComplaintMeasureListResult),
    post: vi.fn(async () => makeItem()),
    ...overrides,
  } as unknown as HttpClient;
}

function buildHandler(http: HttpClient) {
  const repo = createComplaintMeasureRepo(http);
  const service = createComplaintMeasureService(repo);
  return createComplaintMeasureHandler(service);
}

describe('validateListQuery', () => {
  it('正常路径：合法查询参数通过', () => {
    const res = validateListQuery({ keyword: '延迟', status: 'open', page: 1, pageSize: 20 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.keyword).toBe('延迟');
      expect(res.data.status).toBe('open');
    }
  });

  it('参数非法：status 非法返回 INVALID_PARAM', () => {
    const res = validateListQuery({ status: 'bad' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCode.INVALID_PARAM);
  });

  it('参数非法：pageSize 越界返回 INVALID_PARAM', () => {
    const res = validateListQuery({ pageSize: 999 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCode.INVALID_PARAM);
  });
});

describe('validateCreateInput', () => {
  it('正常路径：完整输入通过', () => {
    const res = validateCreateInput(makeInput());
    expect(res.ok).toBe(true);
  });

  it('参数非法：缺少 owner 返回 INVALID_PARAM', () => {
    const res = validateCreateInput({ ...makeInput(), owner: '' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCode.INVALID_PARAM);
  });

  it('参数非法：非对象请求体返回 INVALID_PARAM', () => {
    const res = validateCreateInput(null);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCode.INVALID_PARAM);
  });
});

describe('handler.handleList', () => {
  it('正常路径：调用真 API 客户端并返回列表', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const res = await handler.handleList({ keyword: '延迟' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.total).toBe(1);
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 repo 直接返回错误码', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const res = await handler.handleList({ page: 0 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCode.INVALID_PARAM);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次调用仍正常返回（幂等读）', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const a = await handler.handleList({ keyword: '延迟' });
    const b = await handler.handleList({ keyword: '延迟' });
    expect(a.ok && b.ok).toBe(true);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});

describe('handler.handleCreate', () => {
  it('正常路径：创建成功并调用真 API', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const res = await handler.handleCreate(makeInput());
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.id).toBe('cm-1');
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：缺少 measure 返回 INVALID_PARAM 且不调用 API', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const res = await handler.handleCreate({ ...makeInput(), measure: '   ' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCode.INVALID_PARAM);
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同 requestId 第二次返回 DUPLICATE_SUBMIT 且不重复调用 API', async () => {
    const http = makeHttp();
    const handler = buildHandler(http);
    const first = await handler.handleCreate(makeInput({ requestId: 'req-dup' }));
    const second = await handler.handleCreate(makeInput({ requestId: 'req-dup' }));
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe(ErrorCode.DUPLICATE_SUBMIT);
    expect(http.post).toHaveBeenCalledTimes(1);
  });
});

describe('repo 网络异常', () => {
  it('网络错误映射为 NETWORK_ERROR', async () => {
    const http = makeHttp({
      get: vi.fn(async () => {
        throw new Error('HTTP 500');
      }),
    });
    const handler = buildHandler(http);
    const res = await handler.handleList({});
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCode.NETWORK_ERROR);
  });
});
