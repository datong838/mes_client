import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  computeMaintainReminder,
  MoldUsageError,
  type MoldUsageApi,
  type MoldUsageListResponse,
  type MoldUsageRecord,
} from './moldUsage.js';

function makeRecord(overrides: Partial<MoldUsageRecord> = {}): MoldUsageRecord {
  return {
    id: 'm1',
    moldCode: 'MD-001',
    moldName: '外壳模具',
    machineCode: 'MC-01',
    operator: '张三',
    usageCount: 100,
    maxUsageCount: 1000,
    lastUsedAt: '2024-05-01 08:00:00',
    nextMaintainAt: '2024-06-01 08:00:00',
    status: 'in_use',
    ...overrides,
  };
}

function makeApi(response: MoldUsageListResponse): MoldUsageApi {
  return { list: vi.fn(async () => response) };
}

describe('validateQuery', () => {
  it('正常路径：补全默认值并裁剪关键字', () => {
    const q = validateQuery({ keyword: '  MD-001  ' });
    expect(q).toEqual({ keyword: 'MD-001', status: 'all', page: 1, pageSize: 10 });
  });

  it('参数非法：page 非正整数抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(MoldUsageError);
    try {
      validateQuery({ page: -1 });
    } catch (e) {
      expect((e as MoldUsageError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ pageSize: 101 })).toThrowError(/pageSize/);
  });

  it('参数非法：非法状态抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ status: 'bad' as never })).toThrowError(/非法状态/);
  });
});

describe('computeMaintainReminder', () => {
  it('正常路径：低使用率返回 normal', () => {
    const r = computeMaintainReminder(makeRecord({ usageCount: 100, maxUsageCount: 1000 }));
    expect(r.level).toBe('normal');
    expect(r.ratio).toBeCloseTo(0.1);
  });

  it('参数非法：maxUsageCount 为 0 时不除零', () => {
    const r = computeMaintainReminder(makeRecord({ usageCount: 5, maxUsageCount: 0 }));
    expect(Number.isFinite(r.ratio)).toBe(true);
    expect(r.level).toBe('danger');
  });

  it('重复提交：同一记录多次计算结果稳定（幂等）', () => {
    const rec = makeRecord({ usageCount: 950, maxUsageCount: 1000 });
    const a = computeMaintainReminder(rec);
    const b = computeMaintainReminder(rec);
    expect(a).toEqual(b);
    expect(a.level).toBe('danger');
  });
});

describe('MoldUsageApi 列表接口', () => {
  it('正常路径：返回分页数据', async () => {
    const api = makeApi({ items: [makeRecord()], total: 1, page: 1, pageSize: 10 });
    const res = await api.list(validateQuery({}));
    expect(res.total).toBe(1);
    expect(res.items[0]?.moldCode).toBe('MD-001');
  });

  it('参数非法：非法查询在调用前被拦截', async () => {
    const api = makeApi({ items: [], total: 0, page: 1, pageSize: 10 });
    expect(() => validateQuery({ pageSize: 0 })).toThrowError(MoldUsageError);
    expect(api.list).not.toHaveBeenCalled();
  });

  it('重复提交：相同查询多次调用结果一致（幂等）', async () => {
    const api = makeApi({ items: [makeRecord()], total: 1, page: 1, pageSize: 10 });
    const q = validateQuery({ keyword: 'MD', status: 'in_use' });
    const r1 = await api.list(q);
    const r2 = await api.list(q);
    expect(r1).toEqual(r2);
    expect(api.list).toHaveBeenCalledTimes(2);
  });
});
