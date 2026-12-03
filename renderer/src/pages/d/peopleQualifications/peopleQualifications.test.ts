import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  PEOPLE_QUALIFICATIONS_API,
  createPeopleQualificationsApi,
  parseQualificationPage,
  validateQuery,
  type HttpClientLike,
  type QualificationPage,
} from './peopleQualifications.js';

/** 服务端 page/peopleQualifications 的真实返回形状（老库无资格证表，用 zw + xl） */
const samplePage: QualificationPage = {
  items: [
    {
      id: '0012',
      employeeId: '0012',
      employeeName: '张德明',
      department: '挤压车间',
      position: '班长',
      qualificationName: '高中',
      profession: '',
      identified: true,
    },
    {
      id: '0041',
      employeeId: '0041',
      employeeName: '李国栋',
      department: '挤压车间',
      position: '操作工',
      qualificationName: '',
      profession: '',
      identified: false,
    },
  ],
  total: 212,
  page: 1,
  pageSize: 20,
  missingQualification: 1,
};

describe('validateQuery', () => {
  it('正常路径：补全默认值并裁剪关键字', () => {
    const q = validateQuery({ keyword: '  张三  ' });
    expect(q).toEqual({ keyword: '张三', page: 1, pageSize: 20 });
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
});

describe('parseQualificationPage', () => {
  it('正常路径：解析服务端字段，未登记人数取自服务端', () => {
    const parsed = parseQualificationPage(samplePage);
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0]?.employeeName).toBe('张德明');
    expect(parsed.items[1]?.identified).toBe(false);
    expect(parsed.total).toBe(212);
    expect(parsed.missingQualification).toBe(1);
  });

  it('缺 total/page 时按数组长度兜底，不抛错', () => {
    const parsed = parseQualificationPage({
      items: [{ id: '0001', employeeId: '0001', employeeName: '王', identified: true }],
    });
    expect(parsed.total).toBe(1);
    expect(parsed.page).toBe(1);
    expect(parsed.missingQualification).toBe(0);
  });

  it('参数非法：items 非数组抛 E_BAD_PAYLOAD', () => {
    expect(() => parseQualificationPage({ items: 'x', total: 0, page: 1, pageSize: 20 })).toThrowError(
      ApiError,
    );
  });

  it('参数非法：缺少工号抛 E_BAD_PAYLOAD', () => {
    expect(() => parseQualificationPage({ items: [{ id: '' }] })).toThrowError(ApiError);
  });
});

describe('createPeopleQualificationsApi', () => {
  it('正常路径：调用真 API 路径并透传分页参数（不再传服务端不支持的 status）', async () => {
    const get = vi.fn().mockResolvedValue(samplePage);
    const http: HttpClientLike = { get };
    const api = createPeopleQualificationsApi(http);
    const result = await api.list({ keyword: '张', page: 1, pageSize: 20 });
    expect(result.total).toBe(212);
    expect(get).toHaveBeenCalledWith(PEOPLE_QUALIFICATIONS_API, {
      keyword: '张',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：后端返回坏数据时抛 E_BAD_PAYLOAD', async () => {
    const http: HttpClientLike = { get: vi.fn().mockResolvedValue({ items: null }) };
    const api = createPeopleQualificationsApi(http);
    await expect(api.list({ page: 1, pageSize: 20 })).rejects.toMatchObject({ code: 'E_BAD_PAYLOAD' });
  });

  it('重复查询（幂等）：相同查询多次调用结果一致且无副作用', async () => {
    const get = vi.fn().mockResolvedValue(samplePage);
    const api = createPeopleQualificationsApi({ get });
    const first = await api.list({ page: 1, pageSize: 20 });
    const second = await api.list({ page: 1, pageSize: 20 });
    expect(second).toEqual(first);
    expect(get).toHaveBeenCalledTimes(2);
  });
});
