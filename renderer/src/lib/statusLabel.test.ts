import { describe, expect, it } from 'vitest';
import { statusLabel } from './statusLabel.js';

describe('statusLabel', () => {
  it('常见码翻成中文', () => {
    expect(statusLabel('draft')).toBe('草稿');
    expect(statusLabel('pending')).toBe('待处理');
    expect(statusLabel('in_progress')).toBe('进行中');
    expect(statusLabel('done')).toBe('已完成');
    expect(statusLabel('rejected')).toBe('已驳回');
  });

  it('已经不猜：未知码原样返回，不编中文', () => {
    expect(statusLabel('weird_code')).toBe('weird_code');
    expect(statusLabel('A1')).toBe('A1');
  });

  it('后端已经给中文时原样返回，不二次翻译', () => {
    expect(statusLabel('已完成')).toBe('已完成');
    expect(statusLabel('待审核（自制）')).toBe('待审核（自制）');
  });

  it('大小写与连字符归一', () => {
    expect(statusLabel('In_Progress')).toBe('进行中');
    expect(statusLabel('in-progress')).toBe('进行中');
    expect(statusLabel(' DONE ')).toBe('已完成');
  });

  it('空值返回空串，不返回 undefined', () => {
    expect(statusLabel(undefined)).toBe('');
    expect(statusLabel(null)).toBe('');
    expect(statusLabel('   ')).toBe('');
  });

  it('纯代码不受影响（不误伤订单号/编号）', () => {
    expect(statusLabel('2026080144')).toBe('2026080144');
  });
});
