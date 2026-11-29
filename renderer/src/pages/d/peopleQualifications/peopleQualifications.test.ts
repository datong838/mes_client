import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  createPeopleQualificationsApi,
  parseQualificationPage,
  validateQuery,
  type HttpClientLike,
  type QualificationPage,
} from './peopleQualifications.js';

const samplePage: QualificationPage = {
  items: [
    {
      id: 'q1',
      personId: 'p1',
      personName: '张三',
      department: '生产部',
      position: '焊工',
      qualificationName: '特种作业操作证',
      qualificationLevel: '中级',
      certificateNo: 'CERT-001',
      issuedAt: '2023-01-01',
      expiresAt: '2026-01-01',
      status: 'valid',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：补全默认值并裁剪关键字', () => {
    const q = validateQuery({ keyword: '  张三  ' });
    expect(q).toEqual({ keyword: '张三', status: 'all', page: 1, pageSize: 20 });
  });

  it('参数非法：page 非正整数抛 E_INVALID_ARG', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(ApiError);
    try {
      validateQuery({ page: 0 });
    } catch (e) {
      expect((e as ApiError).code).toBe('E_INVALID_ARG');
    }
  });

  it('参数非法：pageSize 越界抛 E_INVALID_ARG', () => {
    expect(() => validateQuery({ pageSize: 500 })).toThrowError(ApiError);
  });

  it('参数非法：status 非法值抛 E_INVALID_ARG', () => {
    expect(() => validateQuery({ status: 'unknown' as never })).toThrowError(ApiError);
  });
});

describe('parseQualificationPage', () => {
  it('正常路径：解析合法分页数据', () => {
    const parsed = parseQualificationPage(samplePage);
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]?.personName).toBe('张三');
    expect(parsed.total).toBe(1);
  });

  it('参数非法：items 非数组抛 E_BAD_PAYLOAD', () => {
    expect(() => parseQualificationPage({ items: 'x', total: 0, page: 1, pageSize: 20 })).toThrowError(
      ApiError,
    );
  });

  it('参数非法：记录状态非法抛 E_BAD_PAYLOAD', () => {
    const bad = {
      items: [{ ...samplePage.items[0], status: 'weird' }],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    expect(() => parseQualificationPage(bad)).toThrowError(ApiError);
  });
});

describe('createPeopleQualificationsApi', () => {
  it('正常路径：调用真 API 路径并透传参数', async () => {
    const get = vi.fn().mockResolvedValue(samplePage);
    const http: HttpClientLike = { get };
    const api = createPeopleQualificationsApi(http);
    const result = await api.list({ keyword: '张三', status: 'valid', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(get).toHaveBeenCalledWith('/api/tnet/page/peopleQualifications', {
      keyword: '张三',
      status: 'valid',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：后端返回坏数据时抛 E_BAD_PAYLOAD', async () => {
    const http: HttpClientLike = { get: vi.fn().mockResolvedValue({ items: null }) };
    const api = createPeopleQualificationsApi(http);
    await expect(api.list({ page: 1, pageSize: 20 })).rejects.toMatchObject({ code: 'E_BAD_PAYLOAD' });
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且无副作用', async () => {
    const get = vi.fn().mockResolvedValue(samplePage);
    const api = createPeopleQualificationsApi({ get });
    const first = await api.list({ status: 'all', page: 1, pageSize: 20 });
    const second = await api.list({ status: 'all', page: 1, pageSize: 20 });
    expect(second).toEqual(first);
    expect(get).toHaveBeenCalledTimes(2);
  });
});
