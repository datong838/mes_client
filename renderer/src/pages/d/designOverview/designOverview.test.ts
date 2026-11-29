import { describe, expect, it, vi } from 'vitest';
import {
  DESIGN_OVERVIEW_API_BASE,
  buildListQuery,
  createDesignOverviewService,
  validateCreateInput,
  type CreateDesignOverviewInput,
  type DesignOverviewItem,
  type DesignOverviewListResponse,
  type HttpClientLike,
} from './designOverview.js';

function makeItem(overrides: Partial<DesignOverviewItem> = {}): DesignOverviewItem {
  return {
    id: 'd-1',
    title: 'TNET 设计总览',
    owner: 'alice',
    status: 'draft',
    updatedAt: '2024-01-01T00:00:00Z',
    summary: '模块设计总览',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1 } as DesignOverviewListResponse)),
    post: vi.fn(async () => makeItem()),
    ...overrides,
  } as unknown as HttpClientLike;
}

describe('validateCreateInput', () => {
  it('accepts a valid payload', () => {
    const input: CreateDesignOverviewInput = { title: '设计总览', owner: 'alice', summary: '摘要' } as unknown as CreateDesignOverviewInput;
    expect(validateCreateInput(input)).toEqual({ ok: true });
  });

  it('rejects an invalid title', () => {
    const result = validateCreateInput({ title: 'a', owner: 'alice', summary: '' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_TITLE');
  });

  it('rejects an empty owner', () => {
    const result = validateCreateInput({ title: '设计总览', owner: '   ', summary: '' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVALID_OWNER');
  });
});

describe('buildListQuery', () => {
  it('omits empty filters', () => {
    expect(buildListQuery('  ', 'all')).toEqual({});
  });

  it('includes trimmed keyword and status', () => {
    expect(buildListQuery(' tnet ', 'review')).toEqual({ keyword: 'tnet', status: 'review' });
  });

  it('keeps only status when keyword is blank', () => {
    expect(buildListQuery('', 'approved')).toEqual({ status: 'approved' });
  });
});

describe('createDesignOverviewService', () => {
  it('lists items through the real API path', async () => {
    const http = makeHttp();
    const service = createDesignOverviewService(http);
    const res = await service.list('tnet', 'draft');
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('d-1');
    expect(http.get).toHaveBeenCalledWith(DESIGN_OVERVIEW_API_BASE, { keyword: 'tnet', status: 'draft' });
  });

  it('rejects invalid create input before hitting the API', async () => {
    const http = makeHttp();
    const service = createDesignOverviewService(http);
    await expect(service.create({ title: '', owner: 'alice', summary: '' })).rejects.toThrow(/INVALID_TITLE/);
    expect(http.post).not.toHaveBeenCalled();
  });

  it('concurrent creates each complete independently', async () => {
    // service 层不持有 mutex（防重入在页面层：submitting 期间按钮 disabled）。
    // 这里验证两次并发调用各自拿到结果，不会互相吞掉或悬挂。
    const resolvers: Array<(value: DesignOverviewItem) => void> = [];
    const post = vi.fn(
      () =>
        new Promise<DesignOverviewItem>((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createDesignOverviewService(http);
    const payload: CreateDesignOverviewInput = { title: '设计总览', owner: 'alice', summary: '摘要' };

    const first = service.create(payload);
    const second = service.create(payload);

    expect(post).toHaveBeenCalledTimes(2);
    expect(resolvers).toHaveLength(2);
    resolvers[0]?.(makeItem());
    resolvers[1]?.({ ...makeItem(), id: 'd-2' });

    await expect(first).resolves.toMatchObject({ id: 'd-1' });
    await expect(second).resolves.toMatchObject({ id: 'd-2' });
  });
});
