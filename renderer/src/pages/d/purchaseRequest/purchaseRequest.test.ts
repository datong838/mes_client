import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  PurchaseRequestValidationError,
  buildDraftKey,
  createSubmitGuard,
  formatAmount,
  totalAmount,
  validateCreateDraft,
  validateListQuery,
  type CreateDraftInput,
  type PurchaseRequest,
  type PurchaseRequestApi,
  type PurchaseRequestLine,
  type PurchaseRequestListResult,
} from './purchaseRequest.js';

function makeLine(overrides: Partial<PurchaseRequestLine> = {}): PurchaseRequestLine {
  return {
    id: 'line-1',
    materialCode: 'MAT-0001',
    materialName: '示例物料',
    quantity: 2,
    unit: 'PCS',
    unitPrice: 50,
    ...overrides,
  };
}

function makeDraft(overrides: Partial<CreateDraftInput> = {}): CreateDraftInput {
  return {
    title: '采购申请-测试',
    department: '采购部',
    applicant: '张三',
    lines: [makeLine()],
    ...overrides,
  };
}

function makeRequest(overrides: Partial<PurchaseRequest> = {}): PurchaseRequest {
  return {
    id: 'pr-1',
    requestNo: 'PR-20240101-0001',
    title: '采购申请-测试',
    applicant: '张三',
    department: '采购部',
    status: 'DRAFT',
    createdAt: '2024-01-01T00:00:00.000Z',
    lines: [makeLine()],
    ...overrides,
  };
}

function makeApi(): PurchaseRequestApi {
  return {
    list: vi.fn(async (): Promise<PurchaseRequestListResult> => ({
      items: [makeRequest()],
      total: 1,
      page: 1,
      pageSize: 20,
    })),
    create: vi.fn(async (): Promise<PurchaseRequest> => makeRequest()),
  };
}

describe('validateListQuery', () => {
  it('正常路径：合法分页参数通过并裁剪关键字', () => {
    const result = validateListQuery({ page: 2, pageSize: 20, keyword: '  PR-1  ' });
    expect(result).toEqual({ page: 2, pageSize: 20, keyword: 'PR-1' });
  });

  it('参数非法：page 非正整数抛 E_INVALID_PAGE', () => {
    expect(() => validateListQuery({ page: 0, pageSize: 20 })).toThrowError(PurchaseRequestValidationError);
    try {
      validateListQuery({ page: 0, pageSize: 20 });
    } catch (err) {
      expect((err as PurchaseRequestValidationError).code).toBe(ERROR_CODES.INVALID_PAGE);
    }
  });

  it('参数非法：pageSize 越界抛 E_INVALID_PAGE_SIZE', () => {
    try {
      validateListQuery({ page: 1, pageSize: 500 });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as PurchaseRequestValidationError).code).toBe(ERROR_CODES.INVALID_PAGE_SIZE);
    }
  });

  it('重复提交：相同查询被提交守卫拦截', () => {
    const guard = createSubmitGuard();
    const key = JSON.stringify(validateListQuery({ page: 1, pageSize: 20 }));
    expect(guard.tryAcquire(key)).toBe(true);
    expect(guard.tryAcquire(key)).toBe(false);
    guard.release(key);
    expect(guard.tryAcquire(key)).toBe(true);
  });
});

describe('validateCreateDraft', () => {
  it('正常路径：合法草稿通过并规范化字段', () => {
    const result = validateCreateDraft(makeDraft({ title: '  采购申请-测试  ' }));
    expect(result.title).toBe('采购申请-测试');
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]?.materialCode).toBe('MAT-0001');
  });

  it('参数非法：空 lines 抛 E_INVALID_LINES', () => {
    try {
      validateCreateDraft(makeDraft({ lines: [] }));
      throw new Error('should not reach');
    } catch (err) {
      expect((err as PurchaseRequestValidationError).code).toBe(ERROR_CODES.INVALID_LINES);
    }
  });

  it('参数非法：数量非正抛 E_INVALID_LINES', () => {
    try {
      validateCreateDraft(makeDraft({ lines: [makeLine({ quantity: 0 })] }));
      throw new Error('should not reach');
    } catch (err) {
      expect((err as PurchaseRequestValidationError).code).toBe(ERROR_CODES.INVALID_LINES);
    }
  });

  it('重复提交：相同草稿 key 相同且守卫只放行一次', () => {
    const draft = validateCreateDraft(makeDraft());
    const key = buildDraftKey(draft);
    expect(buildDraftKey(validateCreateDraft(makeDraft()))).toBe(key);
    const guard = createSubmitGuard();
    expect(guard.tryAcquire(key)).toBe(true);
    expect(guard.tryAcquire(key)).toBe(false);
  });
});

describe('金额计算与格式化', () => {
  it('正常路径：合计金额按行累加', () => {
    expect(totalAmount([makeLine({ quantity: 2, unitPrice: 50 }), makeLine({ id: 'l2', quantity: 3, unitPrice: 10 })])).toBe(130);
  });

  it('参数非法：空行合计为 0', () => {
    expect(totalAmount([])).toBe(0);
  });

  it('重复提交：格式化结果稳定', () => {
    expect(formatAmount(130)).toBe('130.00');
    expect(formatAmount(130)).toBe('130.00');
  });
});

describe('PurchaseRequestApi 契约', () => {
  it('正常路径：list 返回分页结果', async () => {
    const api = makeApi();
    const result = await api.list({ page: 1, pageSize: 20 });
    expect(result.total).toBe(1);
    expect(result.items[0]?.requestNo).toBe('PR-20240101-0001');
  });

  it('参数非法：create 收到非法草稿时校验抛错', () => {
    expect(() => validateCreateDraft(makeDraft({ applicant: '' }))).toThrowError(PurchaseRequestValidationError);
  });

  it('重复提交：create 幂等守卫阻止并发重复调用', async () => {
    const api = makeApi();
    const guard = createSubmitGuard();
    const draft = validateCreateDraft(makeDraft());
    const key = buildDraftKey(draft);
    const run = async (): Promise<void> => {
      if (!guard.tryAcquire(key)) return;
      try {
        await api.create(draft);
      } finally {
        guard.release(key);
      }
    };
    await Promise.all([run(), run()]);
    expect((api.create as unknown as { mock: { calls: unknown[] } }).mock.calls.length).toBe(1);
  });
});
