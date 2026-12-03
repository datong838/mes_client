import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  MaterialFlowPage,
  buildQuery,
  netTone,
  periodLabel,
  qty,
  toPeriod,
  wan,
} from './materialStats.js';

describe('物料收发统计 · 金额与数量格式', () => {
  it('金额按万元，保留 1 位小数', () => {
    expect(wan(77246514.91)).toBe('7,724.7');
    expect(wan(0)).toBe('0.0');
  });

  it('数量带千分位、最多 2 位小数', () => {
    expect(qty(3830204.2)).toBe('3,830,204.2');
    expect(qty(3000)).toBe('3,000');
  });

  it('非数字不产生 NaN 文本', () => {
    expect(wan(Number.NaN)).toBe('—');
    expect(qty(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('物料收发统计 · 期间', () => {
  it('yyyyMM 显示成 2024-09', () => {
    expect(periodLabel('202409')).toBe('2024-09');
    expect(periodLabel('202611')).toBe('2026-11');
  });

  it('非法期间原样返回，空值显示 —', () => {
    expect(periodLabel('')).toBe('—');
    expect(periodLabel('2024')).toBe('2024');
  });

  it('month 输入值转成服务端要的 6 位', () => {
    expect(toPeriod('2024-09')).toBe('202409');
    expect(toPeriod('202409')).toBe('');
    expect(toPeriod('')).toBe('');
  });
});

describe('物料收发统计 · 查询参数', () => {
  it('空筛选不下发（否则会被当成筛选空类别）', () => {
    expect(buildQuery(2, '', '', '', '')).toEqual({ page: 2, pageSize: 20 });
  });

  it('有筛选才带，且期间转 6 位', () => {
    expect(buildQuery(1, '01001', '铝棒', '2024-09', '2026-11')).toEqual({
      page: 1,
      pageSize: 20,
      category: '01001',
      keyword: '铝棒',
      from: '202409',
      to: '202611',
    });
  });

  it('只有起始月份也成立', () => {
    expect(buildQuery(1, '', '', '2025-01', '')).toEqual({
      page: 1,
      pageSize: 20,
      from: '202501',
    });
  });
});

describe('物料收发统计 · 净额方向', () => {
  it('正=净流入，负=净流出，零=平', () => {
    expect(netTone(1200)).toBe('in');
    expect(netTone(-14847.2)).toBe('out');
    expect(netTone(0)).toBe('flat');
  });
});

describe('物料收发统计 · 页面契约', () => {
  it('沿用 material-stats 端点', () => {
    expect(ENDPOINT).toBe('/api/tnet/material-stats');
  });

  it('页面组件已导出', () => {
    expect(typeof MaterialFlowPage).toBe('function');
  });
});
