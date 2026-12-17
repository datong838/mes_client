import { describe, expect, it } from 'vitest';
import {
  ENDPOINT,
  VIEWS,
  delayLabel,
  delayLevel,
  localToday,
  validateFollowup,
  viewNote,
} from './supplierDeliveryFollowupWorkspace.js';

describe('逾期分档', () => {
  it('未到期 / 30 天内 / 90 天内 / 超 90 天四档', () => {
    expect(delayLevel(0)).toBe('ok');
    expect(delayLevel(-5)).toBe('ok');
    expect(delayLevel(1)).toBe('warn');
    expect(delayLevel(30)).toBe('warn');
    expect(delayLevel(31)).toBe('danger');
    expect(delayLevel(90)).toBe('danger');
    expect(delayLevel(91)).toBe('stale');
    expect(delayLevel(717)).toBe('stale');
  });

  it('超 90 天明确标「僵尸未到货」，不能和普通逾期混为一谈', () => {
    expect(delayLabel(717)).toContain('僵尸未到货');
    expect(delayLabel(15)).toBe('15 天');
    expect(delayLabel(0)).toBe('未到期');
  });
});

describe('跟进登记校验', () => {
  const id = '2024120026#2';
  const today = '2026-12-04';

  it('id 必须形如 采购单号#行号', () => {
    expect(validateFollowup('2024120026', 'x', '', today)?.code).toBe('E_INVALID_ID');
    expect(validateFollowup('', 'x', '', today)?.code).toBe('E_INVALID_ID');
    expect(validateFollowup(id, 'x', '', today)).toBeNull();
  });

  it('跟进内容必填', () => {
    expect(validateFollowup(id, '   ', '', today)?.code).toBe('E_INVALID_NOTE');
  });

  it('跟进内容不超过 200 字', () => {
    expect(validateFollowup(id, 'a'.repeat(201), '', today)?.code).toBe('E_INVALID_NOTE');
    expect(validateFollowup(id, 'a'.repeat(200), '', today)).toBeNull();
  });

  it('承诺交期格式必须 YYYY-MM-DD', () => {
    expect(validateFollowup(id, 'ok', '2026/12/10', today)?.code).toBe('E_INVALID_DATE');
    expect(validateFollowup(id, 'ok', '2026-12-10', today)).toBeNull();
  });

  it('承诺交期不能早于今天 —— 否则会把逾期掩盖成"已承诺"', () => {
    const err = validateFollowup(id, 'ok', '2026-12-03', today);
    expect(err?.code).toBe('E_INVALID_DATE');
    expect(err?.message).toContain('不能早于今天');
  });

  it('不填承诺交期是允许的（只记沟通内容）', () => {
    expect(validateFollowup(id, '已电话联系，未给交期', '', today)).toBeNull();
  });
});

describe('本地日期（不能用 UTC，东八区早上会差一天）', () => {
  it('取本地年月日', () => {
    const d = new Date(2026, 11, 4, 6, 5, 0); // 2026-12-04 06:05 本地
    expect(localToday(d)).toBe('2026-12-04');
  });

  it('UTC 会算成前一天，本地不会', () => {
    const d = new Date(2026, 11, 4, 6, 5, 0);
    // UTC 在东八区同一时刻是 2026-12-03 22:05
    expect(d.toISOString().slice(0, 10)).toBe('2026-12-03');
    expect(localToday(d)).toBe('2026-12-04');
  });

  it('月日补零', () => {
    expect(localToday(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('接口与视图', () => {
  it('列表走 supplier-followup，跟进写同端点/id/followup', () => {
    expect(ENDPOINT).toBe('/api/tnet/delivery/supplier-followup');
  });

  it('四个视图对应后端 status 取值（空=全部）', () => {
    expect(VIEWS.map((v) => v.id)).toEqual(['', 'overdue', 'promised', 'pending']);
  });

  it('视图说明里不出现「可用率」这类算不出来的词', () => {
    // P10/F33：note 数字改 viewNote(stats) 现算；null stats 不回落写死数字
    const joined = VIEWS.map((v) => viewNote(v.id, null)).join(' ');
    expect(joined).not.toContain('可用率');
    expect(joined).not.toMatch(/[0-9][0-9,，]*\s*(条|家|天)/);
  });
});
