import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  validateChangePayload,
  fetchPlanningJourney,
  submitScheduleChange,
  formatProgress,
  PlanningJourneyError,
  PJ_ERROR,
  PLANNING_JOURNEY_ENDPOINT,
  SCHEDULE_CHANGE_ENDPOINT,
  type ApiClient,
  type PlanningJourneyPage,
} from './planningJourney.js';

function makeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ rows: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ ok: true })),
    ...overrides,
  } as unknown as ApiClient;
}

const samplePage: PlanningJourneyPage = {
  rows: [
    {
      id: 'd-1',
      demandNo: 'DM-001',
      productName: '齿轮箱',
      quantity: 100,
      dueDate: '2025-01-31',
      scheduleStatus: 'scheduled',
      progress: 40,
      owner: '张三',
      updatedAt: '2025-01-10T08:00:00Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
} as unknown as PlanningJourneyPage;

describe('planningJourney 查询校验', () => {
  it('正常路径：合法查询被规范化', () => {
    const q = validateQuery({ keyword: '  DM-001  ', status: 'scheduled', page: 1, pageSize: 20 });
    expect(q.keyword).toBe('DM-001');
    expect(q.status).toBe('scheduled');
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
  });

  it('参数非法：page/pageSize/status 抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(PlanningJourneyError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrowError(/pageSize/);
    expect(() =>
      validateQuery({ page: 1, pageSize: 20, status: 'bogus' as never }),
    ).toThrowError(/非法 status/);
    try {
      validateQuery({ page: -1, pageSize: 20 });
    } catch (e) {
      expect((e as PlanningJourneyError).code).toBe(PJ_ERROR.INVALID_QUERY);
    }
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且不抛错', () => {
    const input = { keyword: 'DM', status: 'all' as const, page: 2, pageSize: 10 };
    const a = validateQuery(input);
    const b = validateQuery(input);
    expect(a).toEqual(b);
  });
});

 describe('planningJourney 数据拉取', () => {
  it('正常路径：调用真 API 端点并返回分页数据', async () => {
    const get = vi.fn(async () => samplePage);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const res = await fetchPlanningJourney(client, { page: 1, pageSize: 20, status: 'all' });
    expect(res.total).toBe(1);
    expect(res.rows[0]?.demandNo).toBe('DM-001');
    // 2026-12-05 修正：status='all' 会被后端当字面值过滤（实测 rows 0/total 0），
    // 原断言把「传 all 给后端」写成了契约，导致页面恒「暂无数据」。
    // 现在「全部状态」不传 status 字段。
    expect(get).toHaveBeenCalledWith(PLANNING_JOURNEY_ENDPOINT, {
      keyword: '',
      page: 1,
      pageSize: 20,
    });
  });

  it('正常路径：指定状态时透传 status', async () => {
    const get = vi.fn(async () => samplePage);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    await fetchPlanningJourney(client, { page: 1, pageSize: 20, status: 'in_progress' });
    expect(get).toHaveBeenCalledWith(PLANNING_JOURNEY_ENDPOINT, {
      keyword: '',
      status: 'in_progress',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：非法查询不触达 API 直接抛错', async () => {
    const get = vi.fn(async () => samplePage);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    await expect(
      fetchPlanningJourney(client, { page: 0, pageSize: 20 }),
    ).rejects.toBeInstanceOf(PlanningJourneyError);
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询重复拉取结果一致', async () => {
    const get = vi.fn(async () => samplePage);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const q = { page: 1, pageSize: 20, status: 'all' as const };
    const r1 = await fetchPlanningJourney(client, q);
    const r2 = await fetchPlanningJourney(client, q);
    expect(r1).toEqual(r2);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('planningJourney 排程变更', () => {
  it('正常路径：提交变更调用真 API 端点', async () => {
    const post = vi.fn(async () => ({ ok: true }));
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const res = await submitScheduleChange(client, { id: 'd-1', scheduleStatus: 'in_progress' });
    expect(res.ok).toBe(true);
    expect(post).toHaveBeenCalledWith(SCHEDULE_CHANGE_ENDPOINT, {
      id: 'd-1',
      scheduleStatus: 'in_progress',
    });
  });

  it('参数非法：空 id 或非法状态抛 INVALID_CHANGE', () => {
    expect(() => validateChangePayload({ id: '', scheduleStatus: 'done' })).toThrowError(
      PlanningJourneyError,
    );
    expect(() =>
      validateChangePayload({ id: 'd-1', scheduleStatus: 'nope' as never }),
    ).toThrowError(/非法 scheduleStatus/);
  });

  it('重复提交（幂等）：相同变更重复提交均成功且调用两次', async () => {
    const post = vi.fn(async () => ({ ok: true }));
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const payload = { id: 'd-1', scheduleStatus: 'done' as const };
    const r1 = await submitScheduleChange(client, payload);
    const r2 = await submitScheduleChange(client, payload);
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('planningJourney 展示辅助', () => {
  it('正常路径：进度格式化并夹取范围', () => {
    expect(formatProgress(42.6)).toBe('43%');
    expect(formatProgress(-5)).toBe('0%');
    expect(formatProgress(150)).toBe('100%');
  });

  it('参数非法：非数字进度返回 NaN% 之外的稳定值', () => {
    expect(formatProgress(Number.NaN)).toBe('0%');
  });

  it('重复提交（幂等）：多次格式化结果一致', () => {
    expect(formatProgress(50)).toBe(formatProgress(50));
  });
});
