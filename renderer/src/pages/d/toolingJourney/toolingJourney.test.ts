import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  VIEWS,
  isBatchRegistered,
  reasonShare,
  typeTone,
  viewNote,
  type ReasonStat,
} from './toolingJourney.js';

function stat(over: Partial<ReasonStat> = {}): ReasonStat {
  return {
    reason: '裂桥',
    count: 1176,
    molds: 1176,
    firstSeen: '2017-01-03',
    lastSeen: '2023-11-13',
    ...over,
  };
}

describe('处置大类映射', () => {
  it('03 技术 / 08 商务 / 02 初始化 / 其它归 other', () => {
    expect(typeTone('03')).toBe('tech');
    expect(typeTone('08')).toBe('business');
    expect(typeTone('02')).toBe('init');
    expect(typeTone('14')).toBe('other');
    expect(typeTone('')).toBe('other');
  });
});

describe('批量登记识别（避免把批量导入读成"问题激增"）', () => {
  it('全部记录压在同一天 → 判定集中登记', () => {
    // 实测「初始化」439 条全在 2016-04-27
    expect(isBatchRegistered(stat({ reason: '初始化', count: 439, firstSeen: '2016-04-27', lastSeen: '2016-04-27' }))).toBe(true);
  });

  it('跨越多年 → 不是集中登记', () => {
    expect(isBatchRegistered(stat({ count: 1176, firstSeen: '2017-01-03', lastSeen: '2026-10-31' }))).toBe(false);
  });

  it('条数太少不判定（避免噪声）', () => {
    expect(isBatchRegistered(stat({ count: 9, firstSeen: '2016-04-20', lastSeen: '2016-04-20' }))).toBe(false);
  });

  it('缺日期时按集中处理（无法判断就不能说"逐次处置"）', () => {
    expect(isBatchRegistered(stat({ count: 500, firstSeen: '', lastSeen: '' }))).toBe(true);
  });
});

describe('原因占比', () => {
  it('按总记录数算占比', () => {
    expect(reasonShare(stat({ count: 1886 }), 6805)).toBeCloseTo(0.2771, 3);
    expect(reasonShare(stat({ count: 0 }), 6805)).toBe(0);
  });

  it('总数非法时返回 0，不产生 NaN', () => {
    expect(reasonShare(stat(), 0)).toBe(0);
    expect(reasonShare(stat(), -1)).toBe(0);
  });
});

describe('接口与视图', () => {
  it('走新的 tooling/records，不是复用工装清单接口', () => {
    expect(ENDPOINT).toBe('/api/tnet/tooling/records');
    expect(ENDPOINT).not.toBe('/api/tnet/tooling');
  });

  it('五个视图与后端 view 取值对齐', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['all', 'tech', 'business', 'init', 'other']);
  });

  it('视图说明里不出现「交接」「保养」这类空转措辞', () => {
    // P10/F33：note 数字改 viewNote(summary) 现算；null summary 不回落写死数字
    const joined = VIEWS.map((v) => viewNote(v.id, null)).join(' ');
    expect(joined).not.toContain('交接');
    expect(joined).not.toContain('保养');
    expect(joined).not.toMatch(/[0-9][0-9,，]*\s*(条|付|家)/);
  });
});
