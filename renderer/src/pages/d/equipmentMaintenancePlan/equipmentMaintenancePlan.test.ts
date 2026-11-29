import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  validateCreateInput,
  validateListQuery,
  type MaintenancePlan,
  type MaintenancePlanApi,
  type MaintenancePlanListQuery,
  type MaintenancePlanListResult,
} from './equipmentMaintenancePlan.js';

function createFakeApi(): MaintenancePlanApi {
  const store: MaintenancePlan[] = [];
  let seq = 0;
  return {
    async list(query: MaintenancePlanListQuery): Promise<MaintenancePlanListResult> {
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 20;
      const filtered = store.filter((item) => {
        const statusOk = !query.status || query.status === 'all' || item.status === query.status;
        const keywordOk =
          !query.keyword ||
          item.equipmentName.includes(query.keyword) ||
          item.planName.includes(query.keyword);
        return statusOk && keywordOk;
      });
      const start = (page - 1) * pageSize;
      return {
        items: filtered.slice(start, start + pageSize),
        total: filtered.length,
        page,
        pageSize,
      };
    },
    async create(input: Omit<MaintenancePlan, 'id'>): Promise<MaintenancePlan> {
      const duplicate = store.find(
        (item) => item.equipmentId === input.equipmentId && item.planName === input.planName,
      );
      if (duplicate) {
        throw new ApiError('DUPLICATE_PLAN', '该设备的同名保养计划已存在');
      }
      seq += 1;
      const created: MaintenancePlan = { ...input, id: `plan-${seq}` };
      store.push(created);
      return created;
    },
  };
}

const validInput: Omit<MaintenancePlan, 'id'> = {
  equipmentId: 'EQ-001',
  equipmentName: '注塑机 A',
  planName: '月度保养',
  cycleDays: 30,
  lastMaintainedAt: null,
  nextDueAt: '2025-01-01',
  status: 'active',
  assignee: null,
};

describe('equipmentMaintenancePlan 参数校验', () => {
  it('正常路径：合法查询与创建入参通过校验', () => {
    const query = validateListQuery({ keyword: '注塑', status: 'active', page: 1, pageSize: 10 });
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(10);
    const input = validateCreateInput(validInput);
    expect(input.equipmentId).toBe('EQ-001');
  });

  it('参数非法：page/pageSize/status/cycleDays 非法时抛出错误码', () => {
    expect(() => validateListQuery({ page: 0 })).toThrowError(ApiError);
    expect(() => validateListQuery({ pageSize: 500 })).toThrowError(/pageSize/);
    expect(() => validateListQuery({ status: 'unknown' as never })).toThrowError(/status/);
    expect(() => validateCreateInput({ ...validInput, cycleDays: 0 })).toThrowError(/cycleDays/);
    expect(() => validateCreateInput({ ...validInput, planName: '  ' })).toThrowError(/planName/);
  });

  it('重复提交（幂等）：同名计划第二次创建返回 DUPLICATE_PLAN', async () => {
    const api = createFakeApi();
    const first = await api.create(validInput);
    expect(first.id).toBe('plan-1');
    await expect(api.create(validInput)).rejects.toMatchObject({ code: 'DUPLICATE_PLAN' });
    const list = await api.list({ status: 'all' });
    expect(list.total).toBe(1);
  });
});

describe('equipmentMaintenancePlan 数据流', () => {
  it('正常路径：创建后列表可查询到记录', async () => {
    const api = createFakeApi();
    await api.create(validInput);
    const result = await api.list({ keyword: '注塑', status: 'active' });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.equipmentName).toBe('注塑机 A');
  });

  it('参数非法：list 收到非法分页时由校验层拦截', () => {
    const spy = vi.fn();
    expect(() => {
      const query = validateListQuery({ page: -1 });
      spy(query);
    }).toThrowError(ApiError);
    expect(spy).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：并发重复创建仅保留一条', async () => {
    const api = createFakeApi();
    const results = await Promise.allSettled([api.create(validInput), api.create(validInput)]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    const list = await api.list({});
    expect(list.total).toBe(1);
  });
});
