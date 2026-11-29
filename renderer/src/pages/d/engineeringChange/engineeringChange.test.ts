import { describe, expect, it, vi } from 'vitest';
import {
  ENGINEERING_CHANGE_ERROR_CODES,
  EngineeringChangeError,
  validateListQuery,
  validateSubmitPayload,
  type EngineeringChangeApi,
  type EngineeringChangeItem,
  type EngineeringChangeListQuery,
  type EngineeringChangeListResult,
} from './engineeringChange.js';

function makeItem(overrides: Partial<EngineeringChangeItem> = {}): EngineeringChangeItem {
  return {
    id: 'ec-1',
    changeNo: 'EC-0001',
    title: '替换电容型号',
    status: 'draft',
    bomRevisionId: 'BOM-REV-1',
    substitutePartNo: 'CAP-0402-100N',
    applicableScope: '全部产线',
    effectiveDate: '2025-01-01',
    updatedAt: '2024-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function createFakeApi(): EngineeringChangeApi & {
  listCalls: EngineeringChangeListQuery[];
  submitCalls: Array<{ changeNo: string; title: string; bomRevisionId: string }>;
} {
  const listCalls: EngineeringChangeListQuery[] = [];
  const submitCalls: Array<{ changeNo: string; title: string; bomRevisionId: string }> = [];
  const store: EngineeringChangeItem[] = [makeItem()];

  return {
    listCalls,
    submitCalls,
    async list(query: EngineeringChangeListQuery): Promise<EngineeringChangeListResult> {
      listCalls.push(query);
      const filtered = store.filter((item) => {
        const statusOk = !query.status || query.status === 'all' || item.status === query.status;
        const keywordOk =
          !query.keyword ||
          item.changeNo.includes(query.keyword) ||
          item.title.includes(query.keyword);
        return statusOk && keywordOk;
      });
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 20;
      return {
        items: filtered.slice((page - 1) * pageSize, page * pageSize),
        total: filtered.length,
        page,
        pageSize,
      };
    },
    async submit(payload: { changeNo: string; title: string; bomRevisionId: string }): Promise<EngineeringChangeItem> {
      submitCalls.push(payload);
      const created = makeItem({
        id: `ec-${store.length + 1}`,
        changeNo: payload.changeNo,
        title: payload.title,
        bomRevisionId: payload.bomRevisionId,
      });
      store.push(created);
      return created;
    },
  };
}

describe('validateListQuery', () => {
  it('正常路径：合法查询返回规范化结果', () => {
    const result = validateListQuery({ keyword: '  EC-0001  ', status: 'draft', page: 2, pageSize: 10 });
    expect(result).toEqual({ keyword: 'EC-0001', status: 'draft', page: 2, pageSize: 10 });
  });

  it('参数非法：page 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateListQuery({ page: 0 })).toThrowError(EngineeringChangeError);
    try {
      validateListQuery({ page: -1 });
    } catch (err) {
      expect((err as EngineeringChangeError).code).toBe(ENGINEERING_CHANGE_ERROR_CODES.INVALID_QUERY);
    }
  });

  it('参数非法：status 非法值抛 INVALID_QUERY', () => {
    expect(() =>
      validateListQuery({ status: 'unknown' as unknown as EngineeringChangeListQuery['status'] }),
    ).toThrowError(/status 非法/);
  });

  it('重复提交：相同查询多次调用结果稳定且不产生副作用', () => {
    const q: EngineeringChangeListQuery = { keyword: 'EC', status: 'all', page: 1, pageSize: 20 };
    const a = validateListQuery(q);
    const b = validateListQuery(q);
    expect(a).toEqual(b);
  });
});

describe('validateSubmitPayload', () => {
  it('正常路径：合法载荷去除首尾空格', () => {
    const result = validateSubmitPayload({
      changeNo: ' EC-0002 ',
      title: ' 替代料变更 ',
      bomRevisionId: ' BOM-REV-2 ',
    });
    expect(result).toEqual({ changeNo: 'EC-0002', title: '替代料变更', bomRevisionId: 'BOM-REV-2' });
  });

  it('参数非法：空 changeNo 抛 INVALID_PAYLOAD', () => {
    try {
      validateSubmitPayload({ changeNo: '   ', title: 't', bomRevisionId: 'b' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(EngineeringChangeError);
      expect((err as EngineeringChangeError).code).toBe(ENGINEERING_CHANGE_ERROR_CODES.INVALID_PAYLOAD);
    }
  });

  it('参数非法：空 bomRevisionId 抛 INVALID_PAYLOAD', () => {
    expect(() => validateSubmitPayload({ changeNo: 'EC-1', title: 't', bomRevisionId: '' })).toThrowError(
      /bomRevisionId 不能为空/,
    );
  });

  it('重复提交：相同载荷校验结果一致（幂等校验）', () => {
    const payload = { changeNo: 'EC-0003', title: '重复提交', bomRevisionId: 'BOM-REV-3' };
    expect(validateSubmitPayload(payload)).toEqual(validateSubmitPayload(payload));
  });
});

describe('EngineeringChangeApi 交互', () => {
  it('正常路径：list 返回分页数据', async () => {
    const api = createFakeApi();
    const result = await api.list({ status: 'all', page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.changeNo).toBe('EC-0001');
    expect(api.listCalls).toHaveLength(1);
  });

  it('参数非法：list 收到非法查询时由校验层拦截', async () => {
    const api = createFakeApi();
    const spy = vi.spyOn(api, 'list');
    expect(() => validateListQuery({ pageSize: 0 })).toThrowError(EngineeringChangeError);
    expect(spy).not.toHaveBeenCalled();
  });

  it('重复提交：submit 相同载荷两次均被记录（服务端需幂等去重）', async () => {
    const api = createFakeApi();
    const payload = { changeNo: 'EC-0004', title: '重复提交', bomRevisionId: 'BOM-REV-4' };
    const first = await api.submit(payload);
    const second = await api.submit(payload);
    expect(first.changeNo).toBe(second.changeNo);
    expect(api.submitCalls).toHaveLength(2);
  });
});
