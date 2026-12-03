import { describe, it, expect, vi } from 'vitest';
import {
  computeDepartmentGaps,
  computeSummary,
  createPeopleRepo,
  normalizeCheckStatus,
  statusLabel,
  validateQuery,
  type HttpClient,
  type PayrollCheck,
  type PersonProfile,
} from './peopleReviewWalkthrough.js';

const check = (over: Partial<PayrollCheck> = {}): PayrollCheck => ({
  personId: '140101001',
  personName: '刘海峰',
  period: '2026-11',
  expectedAmount: 7569.35,
  actualAmount: 7569.35,
  difference: 0,
  status: 'matched',
  statusRaw: 'MATCH',
  ...over,
});

const person = (over: Partial<PersonProfile> = {}): PersonProfile => ({
  id: '140101001',
  name: '刘海峰',
  department: '采购科',
  position: '采购科主管',
  hireDate: '2014-01-01',
  baseSalary: 7569.35,
  inJob: true,
  ...over,
});

describe('normalizeCheckStatus', () => {
  it('服务端返回大写 MATCH / MISMATCH 必须能识别（原实现按小写比较，全落未知）', () => {
    expect(normalizeCheckStatus('MATCH')).toBe('matched');
    expect(normalizeCheckStatus('MISMATCH')).toBe('mismatched');
  });

  it('大小写与常见变体都归一', () => {
    expect(normalizeCheckStatus('match')).toBe('matched');
    expect(normalizeCheckStatus(' matched ')).toBe('matched');
    expect(normalizeCheckStatus('Pending')).toBe('pending');
    expect(normalizeCheckStatus(undefined)).toBe('pending');
    expect(normalizeCheckStatus(1)).toBe('pending');
  });
});

describe('statusLabel', () => {
  it('三种状态给中文', () => {
    expect(statusLabel('matched')).toBe('一致');
    expect(statusLabel('mismatched')).toBe('不一致');
    expect(statusLabel('pending')).toBe('待核对');
  });
});

describe('validateQuery', () => {
  it('期间必须是 YYYY-MM', () => {
    expect(validateQuery({ period: '2026-11' }).ok).toBe(true);
    expect(validateQuery({ period: '2026-13' }).ok).toBe(false);
    expect(validateQuery({ period: '202611' }).ok).toBe(false);
    expect(validateQuery({}).ok).toBe(false);
  });

  it('部门传的是代码 departmentCode，不是名称', () => {
    const r = validateQuery({ period: '2026-11', departmentCode: '020102' });
    expect(r.ok && r.value.departmentCode).toBe('020102');
  });

  it('departmentCode 非法类型要拒', () => {
    expect(validateQuery({ period: '2026-11', departmentCode: 1 }).ok).toBe(false);
  });
});

describe('computeSummary', () => {
  it('真实画像：1026 在册 / 少量工资单 → 缺口按差值算', () => {
    const checks = [
      check({ personId: 'a', status: 'matched' }),
      check({ personId: 'b', status: 'mismatched', difference: -100, actualAmount: 7469.35 }),
      check({ personId: 'c', status: 'pending' }),
    ];
    const s = computeSummary(1026, checks);
    expect(s.totalPeople).toBe(1026);
    expect(s.payrollCount).toBe(3);
    expect(s.withoutPayroll).toBe(1023);
    expect(s.matchedCount).toBe(1);
    expect(s.mismatchedCount).toBe(1);
    expect(s.pendingCount).toBe(1);
    expect(s.diffAmount).toBeCloseTo(-100, 2);
  });

  it('没有人员时缺口不出现负数', () => {
    const s = computeSummary(0, [check()]);
    expect(s.withoutPayroll).toBe(0);
  });
});

describe('computeDepartmentGaps', () => {
  it('按部门统计有工资/缺口，按人数降序', () => {
    const people = [
      person({ id: 'a', department: '制造二科' }),
      person({ id: 'b', department: '制造二科' }),
      person({ id: 'c', department: '采购科' }),
      person({ id: 'd', department: '' }),
    ];
    const checks = [check({ personId: 'a' }), check({ personId: 'c' })];
    const gaps = computeDepartmentGaps(people, checks);
    expect(gaps[0]).toEqual({ department: '制造二科', peopleCount: 2, withPayroll: 1, missing: 1 });
    expect(gaps.find((g) => g.department === '(未分配部门)')?.missing).toBe(1);
  });
});

describe('createPeopleRepo', () => {
  it('人员按服务端分页参数请求，部门用 departmentCode', async () => {
    const http = {
      get: vi.fn(async () => ({ items: [], total: 0 })),
    } as unknown as HttpClient;
    const repo = createPeopleRepo(http);
    await repo.listPeople(2, 20, '020102');
    expect(http.get).toHaveBeenCalledWith('/api/tnet/people', {
      page: '2',
      pageSize: '20',
      departmentCode: '020102',
    });
  });

  it('工资核对按 200/页循环拉全量，并归一 status', async () => {
    const first = Array.from({ length: 200 }, (_, i) => ({
      personId: `p${i}`,
      personName: `人${i}`,
      period: '2026-11',
      expectedAmount: 100,
      actualAmount: 100,
      difference: 0,
      status: 'MATCH',
    }));
    const second = [
      {
        personId: 'p200',
        personName: '人200',
        period: '2026-11',
        expectedAmount: 100,
        actualAmount: 90,
        difference: -10,
        status: 'MISMATCH',
      },
    ];
    const calls: Array<Record<string, string> | undefined> = [];
    const http = {
      get: vi.fn(async (_path: string, query?: Record<string, string>) => {
        calls.push(query);
        return query?.page === '1' ? { items: first, total: 201 } : { items: second, total: 201 };
      }),
    } as unknown as HttpClient;
    const repo = createPeopleRepo(http);
    const all = await repo.listAllPayrollChecks('2026-11');
    expect(all).toHaveLength(201);
    expect(calls).toHaveLength(2);
    expect(all[0].status).toBe('matched');
    expect(all[200].status).toBe('mismatched');
    expect(all[200].statusRaw).toBe('MISMATCH');
  });

  it('部门下拉从 master/department 取，过滤空代码', async () => {
    const http = {
      get: vi.fn(async () => ({
        items: [
          { bmdm: '01', bmmc: '行政部' },
          { bmdm: '', bmmc: '脏数据' },
        ],
      })),
    } as unknown as HttpClient;
    const repo = createPeopleRepo(http);
    const depts = await repo.listDepartments();
    expect(depts).toEqual([{ code: '01', name: '行政部' }]);
  });

  it('响应结构不对要抛 BAD_RESPONSE，不当空数据', async () => {
    const http = { get: vi.fn(async () => ({ foo: 1 })) } as unknown as HttpClient;
    const repo = createPeopleRepo(http);
    await expect(repo.listPeople(1, 20)).rejects.toThrow('BAD_RESPONSE');
  });
});
