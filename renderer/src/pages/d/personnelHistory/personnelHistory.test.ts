import { describe, expect, it, vi } from 'vitest';
import {
  PERSONNEL_HISTORY_ENDPOINT,
  PersonnelHistoryApiError,
  fetchPersonnelHistory,
  normalizePage,
  validateQuery,
} from './personnelHistory.js';
import type {
  PersonnelHistoryPage,
  PersonnelHistoryQuery,
  TypedHttpClient,
} from './personnelHistory.js';

function makeClient(payload: unknown): TypedHttpClient {
  return {
    get: vi.fn(async <T,>(_path: string, _params?: Record<string, string | number | undefined>) => {
      return payload as T;
    }),
  } as unknown as TypedHttpClient;}

const samplePayload: PersonnelHistoryPage = {
  items: [
    {
      id: 'ph-1',
      employeeId: 'E1001',
      employeeName: '张三',
      positionCode: 'POS-OP',
      positionName: '操作员',
      departmentName: '生产部',
      qualificationCode: 'Q-WELD',
      qualificationName: '焊接资格',
      qualificationLevel: 'L2',
      startDate: '2024-01-01',
      endDate: null,
      status: 'ACTIVE',
      remark: '首次任职',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('validateQuery', () => {
  it('正常路径：填充默认分页并裁剪关键字', () => {
    const result = validateQuery({ keyword: '  张三  ', status: 'ACTIVE' });
    expect(result.keyword).toBe('张三');
    expect(result.status).toBe('ACTIVE');
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
  });

  it('参数非法：page 为 0 抛 INVALID_PAGE', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(PersonnelHistoryApiError);
    try {
      validateQuery({ page: 0 });
    } catch (err) {
      expect(err).toBeInstanceOf(PersonnelHistoryApiError);
      expect((err as PersonnelHistoryApiError).code).toBe('INVALID_PAGE');
    }
  });

  it('参数非法：status 取值非法抛 INVALID_STATUS', () => {
    const bad = { status: 'UNKNOWN' } as unknown as PersonnelHistoryQuery;
    expect(() => validateQuery(bad)).toThrowError(PersonnelHistoryApiError);
  });

  it('重复提交：相同查询多次校验结果稳定（幂等）', () => {
    const q: PersonnelHistoryQuery = { keyword: '李四', status: 'EXPIRED', page: 2, pageSize: 10 };
    const a = validateQuery(q);
    const b = validateQuery(q);
    expect(a).toEqual(b);
  });
});

describe('normalizePage', () => {
  it('正常路径：解析合法响应', () => {
    const page = normalizePage(samplePayload);
    expect(page.total).toBe(1);
    expect(page.items[0]?.employeeName).toBe('张三');
    expect(page.items[0]?.endDate).toBeNull();
  });

  it('参数非法：items 不是数组抛 INVALID_RESPONSE', () => {
    expect(() => normalizePage({ items: 'x', total: 0, page: 1, pageSize: 20 })).toThrowError(
      PersonnelHistoryApiError,
    );
  });

  it('重复提交：同一响应多次解析结果一致（幂等）', () => {
    const a = normalizePage(samplePayload);
    const b = normalizePage(samplePayload);
    expect(a).toEqual(b);
  });
});

describe('fetchPersonnelHistory', () => {
  it('正常路径：调用真 API 端点并返回规范化分页', async () => {
    const client = makeClient(samplePayload);
    const result = await fetchPersonnelHistory(client, { keyword: '张三', page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
    expect(client.get).toHaveBeenCalledTimes(1);
    const call = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(call?.[0]).toBe(PERSONNEL_HISTORY_ENDPOINT);
    expect(call?.[1]).toMatchObject({ keyword: '张三', page: 1, pageSize: 20 });
  });

  it('参数非法：pageSize 超限时抛错且不发起请求', async () => {
    const client = makeClient(samplePayload);
    await expect(fetchPersonnelHistory(client, { pageSize: 9999 })).rejects.toBeInstanceOf(
      PersonnelHistoryApiError,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询两次请求结果一致（幂等）', async () => {
    const client = makeClient(samplePayload);
    const q: PersonnelHistoryQuery = { status: 'ACTIVE', page: 1, pageSize: 20 };
    const first = await fetchPersonnelHistory(client, q);
    const second = await fetchPersonnelHistory(client, q);
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
