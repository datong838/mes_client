import { describe, it, expect, vi } from 'vitest';
import {
  validateQuery,
  buildReviewSteps,
  computeReviewSummary,
  loadWalkthrough,
  loadWalkthroughIdempotent,
  createPeopleRepo,
  type HttpClient,
  type PeopleRepo,
  type PersonProfile,
  type PayrollCheck,
} from './peopleReviewWalkthrough.js';

const people: PersonProfile[] = [
  { id: 'p1', name: '张三', department: '研发', position: '工程师', hireDate: '2021-03-01', baseSalary: 20000 },
  { id: 'p2', name: '李四', department: '研发', position: '高级工程师', hireDate: '2019-07-15', baseSalary: 30000 },
];

const checks: PayrollCheck[] = [
  { personId: 'p1', period: '2024-06', expectedAmount: 20000, actualAmount: 20000, status: 'matched' },
  { personId: 'p2', period: '2024-06', expectedAmount: 30000, actualAmount: 29500, status: 'mismatched' },
];

function makeRepo(overrides?: Partial<PeopleRepo>): PeopleRepo {
  return {
    fetchPeople: vi.fn(async () => people),
    fetchPayrollChecks: vi.fn(async () => checks),
    ...overrides,
  };
}

describe('validateQuery', () => {
  it('接受合法参数', () => {
    const r = validateQuery({ period: '2024-06', department: '研发' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.period).toBe('2024-06');
      expect(r.value.department).toBe('研发');
    }
  });

  it('拒绝非法 period', () => {
    const r = validateQuery({ period: '2024-13' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('INVALID_PERIOD');
  });

  it('拒绝非字符串 department', () => {
    const r = validateQuery({ period: '2024-06', department: 123 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('INVALID_DEPARTMENT');
  });
});

describe('service 业务规则', () => {
  it('正常路径：步骤与汇总计算正确', () => {
    const steps = buildReviewSteps(people, checks);
    expect(steps).toHaveLength(4);
    expect(steps[0].done).toBe(true);
    expect(steps[1].done).toBe(true);
    expect(steps[2].done).toBe(true);
    expect(steps[3].done).toBe(false);

    const summary = computeReviewSummary(people, checks);
    expect(summary.totalPeople).toBe(2);
    expect(summary.matchedCount).toBe(1);
    expect(summary.mismatchedCount).toBe(1);
    expect(summary.pendingCount).toBe(0);
    expect(summary.totalExpected).toBe(50000);
    expect(summary.totalActual).toBe(49500);
    expect(summary.diffAmount).toBe(-500);
  });

  it('参数非法：空人员列表时步骤未完成', () => {
    const steps = buildReviewSteps([], []);
    expect(steps.every((s) => !s.done)).toBe(true);
    const summary = computeReviewSummary([], []);
    expect(summary.totalPeople).toBe(0);
    expect(summary.diffAmount).toBe(0);
  });

  it('重复提交：相同输入汇总结果稳定', () => {
    const a = computeReviewSummary(people, checks);
    const b = computeReviewSummary(people, checks);
    expect(a).toEqual(b);
  });
});

describe('loadWalkthrough handler 编排', () => {
  it('正常路径：返回完整数据', async () => {
    const repo = makeRepo();
    const r = await loadWalkthrough(repo, { period: '2024-06' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.people).toHaveLength(2);
      expect(r.data.checks).toHaveLength(2);
      expect(r.data.summary.totalPeople).toBe(2);
    }
    expect(repo.fetchPeople).toHaveBeenCalledTimes(1);
    expect(repo.fetchPayrollChecks).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不调用 repo', async () => {
    const repo = makeRepo();
    const r = await loadWalkthrough(repo, { period: 'bad' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('INVALID_PERIOD');
    expect(repo.fetchPeople).not.toHaveBeenCalled();
  });

  it('重复提交：并发相同查询只触发一次 repo 调用', async () => {
    const repo = makeRepo();
    const [a, b] = await Promise.all([
      loadWalkthroughIdempotent(repo, { period: '2024-06' }),
      loadWalkthroughIdempotent(repo, { period: '2024-06' }),
    ]);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(repo.fetchPeople).toHaveBeenCalledTimes(1);
    expect(repo.fetchPayrollChecks).toHaveBeenCalledTimes(1);
  });
});

describe('createPeopleRepo 接真 API 客户端', () => {
  it('正常路径：解析 items', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({ items: people })) as unknown as HttpClient['get'],
    };
    const repo = createPeopleRepo(http);
    const result = await repo.fetchPeople('研发');
    expect(result).toHaveLength(2);
    expect(http.get).toHaveBeenCalledWith('/api/tnet/people', { department: '研发' });
  });

  it('参数非法：响应结构错误抛 BAD_RESPONSE', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({ wrong: true })) as unknown as HttpClient['get'],
    };
    const repo = createPeopleRepo(http);
    await expect(repo.fetchPeople()).rejects.toThrow(/BAD_RESPONSE/);
  });

  it('重复提交：多次调用各自请求且结果一致', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => ({ items: checks })) as unknown as HttpClient['get'],
    };
    const repo = createPeopleRepo(http);
    const a = await repo.fetchPayrollChecks('2024-06', ['p1', 'p2']);
    const b = await repo.fetchPayrollChecks('2024-06', ['p1', 'p2']);
    expect(a).toEqual(b);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});
