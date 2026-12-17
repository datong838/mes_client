import { describe, expect, it } from 'vitest';
import {
  CATEGORY_LABEL,
  ENDPOINT,
  VIEWS,
  daysOut,
  isLongOverdue,
  localToday,
  viewNote,
  type MoldOutRow,
} from './moldCustody.js';

function row(over: Partial<MoldOutRow> = {}): MoldOutRow {
  return {
    id: 'x',
    docNo: '2026100007',
    moldCode: 'CS-4136-4',
    moldModel: '',
    profileName: '',
    customerCode: '',
    customerName: '',
    supplierCode: 'XD035',
    supplierName: '张家港常顺模具科技有限公司',
    reason: '尺寸不良',
    category: 'quality',
    sentAt: '2026-10-27',
    finishedAt: '2026-10-30',
    isOpen: false,
    amount: 200,
    receiver: '140101001',
    maker: '',
    source: 'legacy.full.modelInOut',
    ...over,
  };
}

describe('在外天数', () => {
  it('从发出日算到指定日', () => {
    expect(daysOut(row({ sentAt: '2026-10-01' }), '2026-12-04')).toBe(64);
  });

  it('同一天返回 0', () => {
    expect(daysOut(row({ sentAt: '2026-12-04' }), '2026-12-04')).toBe(0);
  });

  it('日期为空或非法返回 0，不产生 NaN', () => {
    expect(daysOut(row({ sentAt: '' }), '2026-12-04')).toBe(0);
    expect(daysOut(row({ sentAt: 'bad' }), '2026-12-04')).toBe(0);
  });
});

describe('长期在外判定', () => {
  it('未回厂且超 90 天才算长期在外', () => {
    expect(isLongOverdue(row({ isOpen: true, sentAt: '2026-01-20' }), '2026-12-04')).toBe(true);
    expect(isLongOverdue(row({ isOpen: true, sentAt: '2026-11-20' }), '2026-12-04')).toBe(false);
  });

  it('已回厂的不算 — 哪怕当初在外很久', () => {
    expect(isLongOverdue(row({ isOpen: false, sentAt: '2025-01-01' }), '2026-12-04')).toBe(false);
  });
});

describe('本地日期（UTC 会差一天）', () => {
  it('取本地年月日', () => {
    expect(localToday(new Date(2026, 11, 4, 6, 5))).toBe('2026-12-04');
  });

  it('同一时刻 UTC 是前一天，本地不是', () => {
    const d = new Date(2026, 11, 4, 6, 5);
    expect(d.toISOString().slice(0, 10)).toBe('2026-12-03');
    expect(localToday(d)).toBe('2026-12-04');
  });
});

describe('原因归类标签', () => {
  it('三类都有中文名', () => {
    expect(CATEGORY_LABEL.customer).toBe('客户设变');
    expect(CATEGORY_LABEL.quality).toBe('质量返修');
    expect(CATEGORY_LABEL.other).toBe('其他变更');
  });
});

describe('接口与视图', () => {
  it('沿用 mold-custody 端点', () => {
    expect(ENDPOINT).toBe('/api/tnet/mold-custody');
  });

  it('四个视图与后端 view 取值对齐', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'customer', 'quality', 'open']);
  });

  it('视图说明里不再出现「交接」这类做不出来的说法', () => {
    // P10/F33：note 数字改为 viewNote(summary) 现算；null summary 不回落写死数字
    const joined = VIEWS.map((v) => viewNote(v.id, null)).join(' ');
    expect(joined).not.toContain('交接');
    expect(joined).not.toMatch(/[0-9][0-9,，]*\s*(条|付|家|元)/);
  });
});

describe('行模型不再靠 inorout 判方向', () => {
  it('没有 directionRaw / status=OUT 这类字段，改用 isOpen', () => {
    const keys = Object.keys(row());
    expect(keys).not.toContain('directionRaw');
    expect(keys).toContain('isOpen');
    expect(keys).toContain('finishedAt');
  });
});

describe('客户归集字段必须在行模型上', () => {
  it('行上带 型材名 / 客户代码 / 客户名', () => {
    const keys = Object.keys(row());
    expect(keys).toContain('profileName');
    expect(keys).toContain('customerCode');
    expect(keys).toContain('customerName');
  });

  it('型材代码走 moldModel，不是"模具代码"语义 — 它等于 wlmz.wlxh', () => {
    const r = row({ moldModel: 'XD-01-0365', profileName: '封盖式边条', customerCode: '01', customerName: '皇田存货' });
    expect(r.moldModel.startsWith('XD-')).toBe(true);
    expect(r.customerName).not.toBe('');
  });
});
