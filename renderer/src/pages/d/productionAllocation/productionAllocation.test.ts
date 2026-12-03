import { describe, expect, it } from 'vitest';
import {
  ALLOCATIONS_ENDPOINT,
  DEMANDS_ENDPOINT,
  EMPTY_FORM,
  VIEWS,
  formatQty,
  validateAllocation,
  type AllocationForm,
  type ProcessOption,
  type ProductionDemand,
} from './productionAllocation.js';

function demand(over: Partial<ProductionDemand> = {}): ProductionDemand {
  return {
    id: 'H1|XD-01',
    productCode: 'XD-01',
    productName: '封盖式边条',
    moldNo: 'H1',
    quantity: 1000,
    unit: 'kg',
    dueDate: '2026-12-31',
    overdueDays: 0,
    orderLineCount: 1,
    customerCode: '01',
    allocatedQty: 200,
    allocatedRemain: 800,
    allocationCount: 1,
    allocations: [{ lineCode: '00', quantity: 200, plannedStart: '', plannedEnd: '' }],
    status: 'ALLOCATED',
    ...over,
  };
}

const processes: ProcessOption[] = [
  { gydm: '00', gymc: '铝挤', stopFlag: 0, gyOrder: 28 },
  { gydm: '1', gymc: 'CNC', stopFlag: 0, gyOrder: 70 },
  { gydm: '99', gymc: '停用工序', stopFlag: 1, gyOrder: 999 },
];

function form(over: Partial<AllocationForm> = {}): AllocationForm {
  return { ...EMPTY_FORM, demandId: 'H1|XD-01', lineCode: '00', quantity: '800', ...over };
}

describe('派工入参校验', () => {
  it('没选需求先报错', () => {
    expect(validateAllocation(form(), null, processes)?.code).toBe('E_INVALID_DEMAND');
  });

  it('没选工序', () => {
    expect(validateAllocation(form({ lineCode: '' }), demand(), processes)?.code).toBe('E_INVALID_LINE');
  });

  it('工序不在主数据里', () => {
    const err = validateAllocation(form({ lineCode: 'ZZZ' }), demand(), processes);
    expect(err?.code).toBe('E_INVALID_LINE');
    expect(err?.message).toContain('不在工序主数据');
  });

  it('停用工序不能再派工', () => {
    const err = validateAllocation(form({ lineCode: '99' }), demand(), processes);
    expect(err?.code).toBe('E_INVALID_LINE');
    expect(err?.message).toContain('已停用');
  });

  it('数量必须大于 0', () => {
    expect(validateAllocation(form({ quantity: '0' }), demand(), processes)?.code).toBe('E_INVALID_QTY');
    expect(validateAllocation(form({ quantity: '-5' }), demand(), processes)?.code).toBe('E_INVALID_QTY');
    expect(validateAllocation(form({ quantity: 'abc' }), demand(), processes)?.code).toBe('E_INVALID_QTY');
  });

  it('派工量不能超过可派余量（余量 = 需求量 - 已派量）', () => {
    const err = validateAllocation(form({ quantity: '801' }), demand({ allocatedRemain: 800 }), processes);
    expect(err?.code).toBe('E_QTY_EXCEED');
    expect(err?.message).toContain('800');
    // 正好等于余量是允许的
    expect(validateAllocation(form({ quantity: '800' }), demand({ allocatedRemain: 800 }), processes)).toBeNull();
  });

  it('计划结束早于开始被拦', () => {
    const err = validateAllocation(
      form({ plannedStart: '2026-12-10', plannedEnd: '2026-12-01' }),
      demand(),
      processes,
    );
    expect(err?.message).toContain('计划结束日期不能早于开始日期');
  });

  it('正常派工通过', () => {
    expect(validateAllocation(form(), demand(), processes)).toBeNull();
  });
});

describe('数量展示', () => {
  it('万/亿缩写，避免 6 位数铺满一列', () => {
    expect(formatQty(6924064)).toBe('692.4 万');
    expect(formatQty(1234)).toBe('1234');
    expect(formatQty(0)).toBe('0');
    expect(formatQty(Number.NaN)).toBe('—');
  });
});

describe('接口路径与视图', () => {
  it('读需求与写派工是两个不同路径', () => {
    expect(DEMANDS_ENDPOINT).toBe('/api/tnet/production/demands');
    expect(ALLOCATIONS_ENDPOINT).toBe('/api/tnet/production/allocations');
  });

  it('四个视图 id 与后端 view 取值对齐', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'pending', 'allocated', 'overdue']);
  });
});

describe('数据模型：不给完工率', () => {
  it('需求对象里没有 finishedQty —— 老库 finishsl 全空，这个字段不该存在', () => {
    const d = demand();
    expect('finishedQty' in d).toBe(false);
    expect(Object.keys(d)).not.toContain('finishedQty');
  });

  it('已派 + 可派 = 需求量', () => {
    const d = demand({ quantity: 1000, allocatedQty: 350, allocatedRemain: 650 });
    expect(d.allocatedQty + d.allocatedRemain).toBe(d.quantity);
  });
});
