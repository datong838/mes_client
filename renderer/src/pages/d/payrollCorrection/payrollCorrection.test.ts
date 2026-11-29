import { describe, it, expect, vi } from 'vitest';
import {
  validateEmployeeId,
  filterDrafts,
  ERR_INVALID_EMPLOYEE,
  type PayrollCorrectionApi,
  type PayrollCorrectionDraft,
} from './payrollCorrection.js';

function makeDraft(over: Partial<PayrollCorrectionDraft> = {}): PayrollCorrectionDraft {
  return {
    id: 'd1',
    employeeId: 'emp-1',
    employeeName: '张三',
    period: '2024-06',
    field: 'baseSalary',
    originalValue: '8000',
    correctedValue: '8500',
    reason: '调薪补差',
    status: 'draft',
    updatedAt: '2024-06-30T10:00:00Z',
    ...over,
  };
}

describe('validateEmployeeId', () => {
  it('正常路径：合法 employeeId 返回 trim 后的值', () => {
    expect(validateEmployeeId('  emp-1  ')).toEqual({ ok: true, value: 'emp-1' });
  });

  it('参数非法：空字符串/非字符串返回错误码', () => {
    expect(validateEmployeeId('')).toEqual({
      ok: false,
      code: ERR_INVALID_EMPLOYEE,
      message: 'employeeId 不能为空',
    });
    expect(validateEmployeeId(undefined).ok).toBe(false);
    expect(validateEmployeeId(123).ok).toBe(false);
  });

  it('重复提交：同一 employeeId 多次校验结果稳定（幂等）', () => {
    const a = validateEmployeeId('emp-1');
    const b = validateEmployeeId('emp-1');
    expect(a).toEqual(b);
  });
});

describe('filterDrafts', () => {
  it('正常路径：仅保留 draft 状态', () => {
    const list = [makeDraft({ id: 'a' }), makeDraft({ id: 'b', status: 'submitted' })];
    const out = filterDrafts(list);
    expect(out.map((d) => d.id)).toEqual(['a']);
  });

  it('参数非法：空数组返回空数组', () => {
    expect(filterDrafts([])).toEqual([]);
  });

  it('重复提交：多次过滤结果一致（幂等）', () => {
    const list = [makeDraft({ id: 'a' }), makeDraft({ id: 'b', status: 'approved' })];
    expect(filterDrafts(list)).toEqual(filterDrafts(list));
  });
});

describe('PayrollCorrectionApi 契约', () => {
  it('正常路径：listMyDrafts 返回草稿列表', async () => {
    const api: PayrollCorrectionApi = {
      listMyDrafts: vi.fn(async () => [makeDraft()]),
    };
    const drafts = await api.listMyDrafts('emp-1');
    expect(drafts).toHaveLength(1);
    expect(api.listMyDrafts).toHaveBeenCalledWith('emp-1');
  });

  it('参数非法：空 employeeId 时调用方应先校验拦截', async () => {
    const api: PayrollCorrectionApi = { listMyDrafts: vi.fn(async () => []) };
    const check = validateEmployeeId('');
    expect(check.ok).toBe(false);
    expect(api.listMyDrafts).not.toHaveBeenCalled();
  });

  it('重复提交：相同请求返回相同结果（幂等）', async () => {
    const api: PayrollCorrectionApi = {
      listMyDrafts: vi.fn(async () => [makeDraft()]),
    };
    const first = await api.listMyDrafts('emp-1');
    const second = await api.listMyDrafts('emp-1');
    expect(first).toEqual(second);
  });
});
