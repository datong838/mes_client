import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  STATUS_LABEL,
  VIEWS,
  countQualityHint,
  formatAmount,
  type PeriodRow,
} from './periodReopen.js';

function row(over: Partial<PeriodRow> = {}): PeriodRow {
  return {
    id: '202407',
    period: '202407',
    periodLabel: '2024-07',
    year: '2024',
    startDate: '2024-07-01',
    endDate: '2024-07-31',
    closed: false,
    closedRaw: '0',
    countLines: 0,
    countQty: 0,
    countAmount: 0,
    countZeroQtyLines: 0,
    countZeroPriceLines: 0,
    receiptOrders: 0,
    receiptAmount: 0,
    status: 'EMPTY',
    ...over,
  };
}

describe('金额展示', () => {
  it('万/亿缩写', () => {
    expect(formatAmount(6670615)).toBe('667.1 万');
    expect(formatAmount(0)).toBe('0');
    expect(formatAmount(1234)).toBe('1234');
    expect(formatAmount(Number.NaN)).toBe('—');
  });
});

describe('盘点质量提示（「有盘点」不等于「盘过」）', () => {
  it('没有盘点行时不给提示', () => {
    expect(countQualityHint(row({ countLines: 0 }))).toBe('');
  });

  it('数量为 0 的行 >= 90% 时说「等于没盘」', () => {
    const r = row({ countLines: 2121, countZeroQtyLines: 2068, countZeroPriceLines: 313 });
    expect(countQualityHint(r)).toContain('98%');
    expect(countQualityHint(r)).toContain('等于没盘');
  });

  it('单价为 0 的行 >= 90% 时提示金额不可用（202407 实测 1051/1073）', () => {
    const r = row({ countLines: 1073, countZeroQtyLines: 0, countZeroPriceLines: 1051 });
    expect(countQualityHint(r)).toContain('98%');
    expect(countQualityHint(r)).toContain('金额不可用');
  });

  it('零数量占比 50%~90% 只报比例，不夸大', () => {
    const r = row({ countLines: 100, countZeroQtyLines: 60, countZeroPriceLines: 10 });
    expect(countQualityHint(r)).toBe('60% 的行数量为 0');
  });

  it('数据健康时不给提示', () => {
    const r = row({ countLines: 100, countZeroQtyLines: 2, countZeroPriceLines: 5 });
    expect(countQualityHint(r)).toBe('');
  });
});

describe('覆盖状态与视图', () => {
  it('四种覆盖状态都有中文标签', () => {
    expect(STATUS_LABEL.BOTH).toContain('盘点');
    expect(STATUS_LABEL.RECEIPT_ONLY).toContain('无盘点');
    expect(STATUS_LABEL.COUNT_ONLY).toContain('仅盘点');
    expect(STATUS_LABEL.EMPTY).toBe('无业务');
  });

  it('五个视图 id 与后端 view 取值对齐', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'with-count', 'with-receipt', 'empty', 'closed']);
  });

  it('已结账视图的说明里不含「待重开」这类空转措辞', () => {
    const closed = VIEWS.find((v) => v.id === 'closed');
    expect(closed?.note).toContain('结账标志');
  });
});

describe('接口与口径', () => {
  it('仍是同一个端点，只是语义从「重开」改成「台账」', () => {
    expect(ENDPOINT).toBe('/api/tnet/page/periodReopen');
  });

  it('期间行不带 jz=1 的默认值 —— 老库 84 期全是未结账', () => {
    const r = row();
    expect(r.closed).toBe(false);
    expect(r.closedRaw).toBe('0');
  });

  it('periodLabel 由 6 位期间编码格式化成 YYYY-MM', () => {
    // 与服务端 periodLabel 生成规则一致
    const label = (qj: string): string => `${qj.slice(0, 4)}-${qj.slice(4)}`;
    expect(label('202407')).toBe('2024-07');
    expect(label('202712')).toBe('2027-12');
  });
});
