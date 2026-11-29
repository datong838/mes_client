import { describe, it, expect } from 'vitest';
import {
  validateDraftInput,
  validateListParams,
  PersonnelChangeError,
  type PersonnelChangeApi,
  type PersonnelChangeDraft,
  type PersonnelChangeListResult,
} from './personnelChange.js';

function makeDraft(overrides: Partial<PersonnelChangeDraft> = {}): PersonnelChangeDraft {
  return {
    id: 'pc-1',
    employeeId: 'E001',
    employeeName: '张三',
    fromPosition: '工程师',
    toPosition: '高级工程师',
    effectiveDate: '2024-06-01',
    reason: '晋升',
    status: 'draft',
    updatedAt: '2024-05-01T00:00:00.000Z',
    ...overrides,
  };
}

class FakeApi implements PersonnelChangeApi {
  public readonly created: Array<Omit<PersonnelChangeDraft, 'id' | 'status' | 'updatedAt'>> = [];
  private readonly seen = new Set<string>();
  public listCalls = 0;

  async list(params: { page: number; pageSize: number; keyword?: string }): Promise<PersonnelChangeListResult> {
    const check = validateListParams(params);
    if (!check.ok) {
      throw new PersonnelChangeError('INVALID_PARAM', check.errors.join('; '));
    }
    this.listCalls += 1;
    return { items: [makeDraft()], total: 1 };
  }

  async create(input: Omit<PersonnelChangeDraft, 'id' | 'status' | 'updatedAt'>): Promise<PersonnelChangeDraft> {
    const check = validateDraftInput(input);
    if (!check.ok) {
      throw new PersonnelChangeError('INVALID_PARAM', check.errors.join('; '));
    }
    const key = `${input.employeeId}|${input.effectiveDate}|${input.toPosition}`;
    if (this.seen.has(key)) {
      throw new PersonnelChangeError('DUPLICATE_SUBMIT', '重复提交');
    }
    this.seen.add(key);
    this.created.push(input);
    return makeDraft({ ...input, id: `pc-${this.created.length}` });
  }
}

describe('validateDraftInput', () => {
  it('正常路径：合法输入通过校验', () => {
    const result = validateDraftInput({
      employeeId: 'E001',
      employeeName: '张三',
      fromPosition: '工程师',
      toPosition: '高级工程师',
      effectiveDate: '2024-06-01',
      reason: '晋升',
    });
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('参数非法：缺少必填与日期格式错误被拦截', () => {
    const result = validateDraftInput({ employeeId: '', effectiveDate: '2024/06/01' });
    expect(result.ok).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
    expect(result.errors.some((e) => e.includes('effectiveDate'))).toBe(true);
  });

  it('重复提交：相同业务键第二次提交抛出 DUPLICATE_SUBMIT', async () => {
    const api = new FakeApi();
    const input = {
      employeeId: 'E001',
      employeeName: '张三',
      fromPosition: '工程师',
      toPosition: '高级工程师',
      effectiveDate: '2024-06-01',
      reason: '晋升',
    };
    await api.create(input);
    await expect(api.create(input)).rejects.toMatchObject({ code: 'DUPLICATE_SUBMIT' });
    expect(api.created).toHaveLength(1);
  });
});

describe('validateListParams', () => {
  it('正常路径：合法分页参数通过', () => {
    expect(validateListParams({ page: 1, pageSize: 20 }).ok).toBe(true);
  });

  it('参数非法：page/pageSize 越界被拦截', () => {
    const result = validateListParams({ page: 0, pageSize: 500 });
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(2);
  });

  it('重复提交：list 幂等，多次调用返回一致结果', async () => {
    const api = new FakeApi();
    const a = await api.list({ page: 1, pageSize: 20 });
    const b = await api.list({ page: 1, pageSize: 20 });
    expect(a).toEqual(b);
    expect(api.listCalls).toBe(2);
  });
});
