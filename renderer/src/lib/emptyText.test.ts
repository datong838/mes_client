import { describe, expect, it } from 'vitest';
import { emptyText, explainHttpError, reasonFromStatus } from './emptyText.js';

describe('emptyText', () => {
  it('尚未查询时不能说「暂无」', () => {
    const s = emptyText('idle', { subject: '生产任务', condition: '选择产线与班次' });
    expect(s).toContain('尚未查询');
    expect(s).toContain('选择产线与班次');
    expect(s).not.toContain('暂无');
  });

  it('没有条件描述时给通用引导', () => {
    expect(emptyText('idle', { subject: 'X' })).toContain('选择条件');
  });

  it('查过且为空时说暂无', () => {
    expect(emptyText('empty', { subject: '验收记录' })).toBe('暂无验收记录');
  });

  it('筛选条件为空时限定到当前条件', () => {
    expect(emptyText('filtered', { subject: '工单' })).toContain('当前条件下');
  });

  it('契约缺失时明确说来源缺失，不背锅成没数据', () => {
    const s = emptyText('no-contract', { subject: '会话预览' });
    expect(s).toContain('来源缺失');
    expect(s).not.toContain('暂无');
  });

  it('无权限时说的是权限而不是没数据', () => {
    const s = emptyText('forbidden', { subject: '工资条' });
    expect(s).toContain('无权');
    expect(s).not.toContain('暂无');
  });
});

describe('reasonFromStatus', () => {
  it('403 归无权限、404/501 归契约缺失、其余归失败', () => {
    expect(reasonFromStatus(403)).toBe('forbidden');
    expect(reasonFromStatus(404)).toBe('no-contract');
    expect(reasonFromStatus(501)).toBe('no-contract');
    expect(reasonFromStatus(500)).toBe('failed');
    expect(reasonFromStatus(400)).toBe('failed');
  });
});

describe('explainHttpError', () => {
  it('把 HTTP 404 换成来源缺失', () => {
    expect(explainHttpError('HTTP 404 {"error":"not found"}', '采购申请')).toContain('来源缺失');
  });

  it('把 HTTP 403 换成无权限', () => {
    expect(explainHttpError('HTTP 403', '工资条')).toContain('无权');
  });

  it('非 HTTP 错误回业务兜底句（H06 §2.1-②：不再回显英文原文）', () => {
    const out = explainHttpError('Failed to fetch');
    expect(out).toContain('查询暂时无法完成');
    expect(out).not.toContain('Failed');
  });
});
