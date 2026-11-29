import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCodes,
  createMaterialService,
  validateCreateInput,
  validateListQuery,
  type HttpClient,
  type MaterialListResult,
  type QualityPolicyMaterial,
} from './qualityPolicyMaterials.js';

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 }) as MaterialListResult),
    post: vi.fn(async () => ({
      id: 'm-1',
      code: 'QP-001',
      title: '质量政策材料',
      category: 'policy',
      status: 'draft',
      version: 'v1',
      owner: 'alice',
      updatedAt: '2024-01-01T00:00:00Z',
    }) as QualityPolicyMaterial),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateListQuery', () => {
  it('正常路径：合法查询通过', () => {
    const res = validateListQuery({ page: 1, pageSize: 20, status: 'all' });
    expect(res.ok).toBe(true);
  });

  it('参数非法：page 为 0 被拒绝', () => {
    const res = validateListQuery({ page: 0, pageSize: 20 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_QUERY);
  });

  it('参数非法：pageSize 超上限被拒绝', () => {
    const res = validateListQuery({ page: 1, pageSize: 999 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_QUERY);
  });
});

describe('validateCreateInput', () => {
  it('正常路径：合法输入通过并 trim', () => {
    const res = validateCreateInput({ code: ' QP-001 ', title: ' 质量政策 ', category: 'policy', owner: 'alice' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.code).toBe('QP-001');
      expect(res.data.title).toBe('质量政策');
    }
  });

  it('参数非法：code 过短被拒绝', () => {
    const res = validateCreateInput({ code: 'a', title: '标题', category: 'policy', owner: 'alice' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_INPUT);
  });

  it('参数非法：owner 为空被拒绝', () => {
    const res = validateCreateInput({ code: 'QP-001', title: '标题', category: 'policy', owner: '   ' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_INPUT);
  });
});

describe('createMaterialService', () => {
  it('正常路径：list 调用真实 API 并返回数据', async () => {
    const http = makeHttp();
    const service = createMaterialService(http);
    const res = await service.list({ page: 1, pageSize: 20, status: 'all' });
    expect(res.ok).toBe(true);
    expect(http.get).toHaveBeenCalledTimes(1);
    if (res.ok) expect(res.data.total).toBe(0);
  });

  it('参数非法：list 不发起请求', async () => {
    const http = makeHttp();
    const service = createMaterialService(http);
    const res = await service.list({ page: -1, pageSize: 20 });
    expect(res.ok).toBe(false);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同 code 第二次返回 DUPLICATE_SUBMIT', async () => {
    const http = makeHttp();
    const service = createMaterialService(http);
    const input = { code: 'QP-001', title: '质量政策材料', category: 'policy', owner: 'alice' };
    const first = await service.create(input);
    expect(first.ok).toBe(true);
    const second = await service.create(input);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe(ErrorCodes.DUPLICATE_SUBMIT);
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('网络错误：post 抛错时返回错误码', async () => {
    const http = makeHttp({
      post: vi.fn(async () => {
        throw { code: 'E_SERVER', message: '服务端异常' };
      }),
    });
    const service = createMaterialService(http);
    const res = await service.create({ code: 'QP-002', title: '标题', category: 'policy', owner: 'bob' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('E_SERVER');
  });
});
