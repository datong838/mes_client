import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCodes,
  handleLoadPayslip,
  handleSubmitAppeal,
  hasPendingAppeal,
  isValidPeriod,
  validateReason,
  type HttpClient,
  type Payslip,
  type PayslipAppeal,
  type PayslipRepo,
} from './payslipAppeal.js';

function makePayslip(overrides: Partial<Payslip> = {}): Payslip {
  return {
    id: 'ps-001',
    period: '2024-06',
    employeeId: 'emp-1',
    employeeName: '张三',
    grossAmount: 10000,
    netAmount: 8000,
    items: [{ code: 'BASE', name: '基本工资', amount: 10000 }],
    issuedAt: '2024-06-30',
    ...overrides,
  };
}

function makeAppeal(overrides: Partial<PayslipAppeal> = {}): PayslipAppeal {
  return {
    id: 'ap-001',
    payslipId: 'ps-001',
    reason: '金额有误，请核对',
    status: 'pending',
    createdAt: '2024-07-01T00:00:00Z',
    ...overrides,
  };
}

function makeRepo(overrides: Partial<PayslipRepo> = {}): PayslipRepo {
  return {
    fetchMyPayslip: vi.fn(async () => makePayslip()),
    listAppeals: vi.fn(async () => [] as PayslipAppeal[]),
    createAppeal: vi.fn(async (_payslipId: string, reason: string) =>
      makeAppeal({ reason }),
    ),
    ...overrides,
  };
}

describe('validateReason', () => {
  it('接受合法原因并去除首尾空白', () => {
    const result = validateReason('  金额有误，请核对  ');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toBe('金额有误，请核对');
    }
  });

  it('拒绝过短原因', () => {
    const result = validateReason('短');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.INVALID_REASON);
    }
  });

  it('拒绝超长原因', () => {
    const result = validateReason('x'.repeat(501));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.INVALID_REASON);
    }
  });
});

describe('isValidPeriod', () => {
  it('接受 YYYY-MM', () => {
    expect(isValidPeriod('2024-06')).toBe(true);
  });

  it('拒绝非法月份', () => {
    expect(isValidPeriod('2024-13')).toBe(false);
  });

  it('拒绝错误格式', () => {
    expect(isValidPeriod('2024/06')).toBe(false);
  });
});

describe('handleLoadPayslip', () => {
  it('正常路径返回工资条与申诉列表', async () => {
    const repo = makeRepo({
      listAppeals: vi.fn(async () => [makeAppeal()]),
    });
    const result = await handleLoadPayslip(repo, { period: '2024-06' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.payslip.id).toBe('ps-001');
      expect(result.data.appeals).toHaveLength(1);
    }
    expect(repo.fetchMyPayslip).toHaveBeenCalledWith('2024-06');
  });

  it('参数非法返回 INVALID_PERIOD 且不访问 repo', async () => {
    const repo = makeRepo();
    const result = await handleLoadPayslip(repo, { period: 'bad' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.INVALID_PERIOD);
    }
    expect(repo.fetchMyPayslip).not.toHaveBeenCalled();
  });

  it('repo 抛错时返回 NETWORK 错误', async () => {
    const repo = makeRepo({
      fetchMyPayslip: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const result = await handleLoadPayslip(repo, { period: '2024-06' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.NETWORK);
      expect(result.error.message).toBe('boom');
    }
  });
});

describe('handleSubmitAppeal', () => {
  it('正常路径创建申诉', async () => {
    const repo = makeRepo();
    const result = await handleSubmitAppeal(repo, {
      payslipId: 'ps-001',
      reason: '金额有误，请核对',
      existingAppeals: [],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.payslipId).toBe('ps-001');
      expect(result.data.reason).toBe('金额有误，请核对');
    }
    expect(repo.createAppeal).toHaveBeenCalledTimes(1);
  });

  it('参数非法（空 payslipId）返回 INVALID_PAYSLIP_ID', async () => {
    const repo = makeRepo();
    const result = await handleSubmitAppeal(repo, {
      payslipId: '   ',
      reason: '金额有误，请核对',
      existingAppeals: [],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.INVALID_PAYSLIP_ID);
    }
    expect(repo.createAppeal).not.toHaveBeenCalled();
  });

  it('重复提交（已有 pending 申诉）返回 DUPLICATE_APPEAL 且不重复创建', async () => {
    const repo = makeRepo();
    const result = await handleSubmitAppeal(repo, {
      payslipId: 'ps-001',
      reason: '金额有误，请核对',
      existingAppeals: [makeAppeal({ status: 'pending' })],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.DUPLICATE_APPEAL);
    }
    expect(repo.createAppeal).not.toHaveBeenCalled();
  });
});

describe('hasPendingAppeal', () => {
  it('存在 pending 返回 true', () => {
    expect(hasPendingAppeal([makeAppeal({ status: 'pending' })])).toBe(true);
  });

  it('无 pending 返回 false', () => {
    expect(hasPendingAppeal([makeAppeal({ status: 'accepted' })])).toBe(false);
  });

  it('空列表返回 false', () => {
    expect(hasPendingAppeal([])).toBe(false);
  });
});

describe('HttpClient 契约', () => {
  it('repo 通过 http 客户端访问真 API 路径（2026-12-05 重映射）', async () => {
    // 原断言写的是 `/tnet/payslip/me`——后端根本没有这条路径（真实为 page/payslipAppeal/payslips）。
    const rawLine = {
      id: 'PR-2024-06-ALL:140101001',
      period: '2024-06',
      employeeCode: '140101001',
      employeeName: '刘海峰',
      grossPay: 8069.35,
      netPay: 7769.35,
      baseWages: 7569.35,
      allowance: 500,
      deduction: 300,
      adjustment: 0,
    };
    const http: HttpClient = {
      get: vi.fn(async () => ({ items: [rawLine] })),
      post: vi.fn(async () => makeAppeal()),
    } as unknown as HttpClient;
    const { createPayslipRepo } = await import('./payslipAppeal.js');
    const repo = createPayslipRepo(http);

    const slip = await repo.fetchMyPayslip('2024-06');
    expect(http.get).toHaveBeenCalledWith('/api/tnet/page/payslipAppeal/payslips', {
      period: '2024-06',
      page: 1,
      pageSize: 1,
    });
    expect(slip.grossAmount).toBe(8069.35);
    expect(slip.items.map((x) => x.code)).toEqual(['baseWages', 'allowance', 'deduction', 'adjustment']);
    expect(slip.issuedAt).toBe('');

    await repo.createAppeal('PR-2024-06-ALL:140101001', '扣款不对');
    expect(http.post).toHaveBeenCalledWith('/api/tnet/page/payslipAppeal/appeal', {
      employeeCode: '140101001',
      period: '2024-06',
      reason: '扣款不对',
    });
  });
});
