// @ts-nocheck — 视觉稿移植
import { describe, expect, it, vi } from 'vitest';
import {
  EMPTY_FORM,
  validateForm,
  type FormValues,
  type InspectionStandard,
  type InspectionStandardsApi,
} from './inspectionStandards.js';

function makeApi(overrides?: Partial<InspectionStandardsApi>): InspectionStandardsApi {
  const store: InspectionStandard[] = [
    {
      id: 'std-1',
      code: 'IQC-001',
      name: '来料外观检验',
      category: 'IQC',
      samplingLevel: 'II',
      aql: 1.0,
      status: 'active',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
  ];
  const base: InspectionStandardsApi = {
    list: vi.fn(async () => ({ items: store.slice(), total: store.length })),
    create: vi.fn(async (input) => {
      const created: InspectionStandard = {
        ...input,
        id: `std-${store.length + 1}`,
        updatedAt: '2024-01-02T00:00:00.000Z',
      };
      store.push(created);
      return created;
    }),
  };
  return { ...base, ...overrides };
}

function validForm(): FormValues {
  return { ...EMPTY_FORM, code: 'IQC-002', name: '来料尺寸检验', category: 'IQC' };
}

describe('validateForm', () => {
  it('正常路径：合法表单返回规范化值', () => {
    const result = validateForm(validForm());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.code).toBe('IQC-002');
      expect(result.value.aql).toBe(1.0);
      expect(result.value.status).toBe('active');
    }
  });

  it('参数非法：空编码返回 E_CODE_REQUIRED', () => {
    const result = validateForm({ ...validForm(), code: '   ' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('E_CODE_REQUIRED');
    }
  });

  it('参数非法：AQL 越界返回 E_AQL_INVALID', () => {
    const result = validateForm({ ...validForm(), aql: '101' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('E_AQL_INVALID');
    }
  });

  it('参数非法：编码格式错误返回 E_CODE_FORMAT', () => {
    const result = validateForm({ ...validForm(), code: 'a b' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('E_CODE_FORMAT');
    }
  });
});

describe('InspectionStandardsApi 契约', () => {
  it('正常路径：list 返回分页数据', async () => {
    const api = makeApi();
    const result = await api.list({ page: 1, pageSize: 10 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.code).toBe('IQC-001');
  });

  it('参数非法：create 收到非法输入时由调用方校验拦截', async () => {
    const api = makeApi();
    const invalid = validateForm({ ...EMPTY_FORM, code: '', name: '', category: '' });
    expect(invalid.ok).toBe(false);
    expect(api.create).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同编码第二次提交被服务端拒绝', async () => {
    const seen = new Set<string>();
    const api = makeApi({
      create: vi.fn(async (input) => {
        if (seen.has(input.code)) {
          throw new Error('E_DUPLICATE_CODE: 标准编码已存在');
        }
        seen.add(input.code);
        return {
          ...input,
          id: 'std-dup',
          updatedAt: '2024-01-02T00:00:00.000Z',
        };
      }),
    });
    const validation = validateForm(validForm());
    expect(validation.ok).toBe(true);
    if (!validation.ok) {
      return;
    }
    const first = await api.create(validation.value);
    expect(first.code).toBe('IQC-002');
    await expect(api.create(validation.value)).rejects.toThrow(/E_DUPLICATE_CODE/);
  });
});
