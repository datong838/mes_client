import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { emptyText, explainHttpError } from './emptyText.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const LIVE_SRC = readFileSync(join(HERE, '..', 'components', 'LiveList.tsx'), 'utf-8');
const HINT_SRC = readFileSync(join(HERE, '..', 'components', 'PageEmptyHint.tsx'), 'utf-8');

/**
 * H06 · 共享组件域-空态文案与实时列表（方案《共享组件域-空态文案与实时列表-详细技术方案-20261219》）
 * ① emptyText 源头业务化（no-contract + explainHttpError 中文兜底）；② LiveList query 变化回第 1 页 + 空态主语参数化；
 * ③ PageEmptyHint 中性话（不臆断"数据为空"）；六因分类/真值不动。
 */

describe('H06 §2.1 emptyText 源头业务化', () => {
  it('no-contract 源头即业务话：无「后端未提供/接口」开发用语，保留来源缺失语义', () => {
    const s = emptyText('no-contract', { subject: '会话预览' });
    expect(s).not.toContain('后端');
    expect(s).not.toContain('接口');
    expect(s).toContain('暂未开放');
    expect(s).toContain('来源缺失');
    expect(s).not.toContain('暂无');
  });

  it('explainHttpError 无 HTTP 状态码时回业务兜底句（不再原样回显英文 Failed to fetch）', () => {
    const out = explainHttpError('Failed to fetch');
    expect(out).not.toMatch(/[A-Za-z]{4,}\s+[A-Za-z]{2,}/);
    expect(out).toContain('查询暂时');
  });

  it('HTTP 状态码路径保留：404→来源缺失、403→无权、500→失败', () => {
    expect(explainHttpError('HTTP 404 x', '采购申请')).toContain('来源缺失');
    expect(explainHttpError('HTTP 403', '工资条')).toContain('无权');
    expect(explainHttpError('HTTP 500', '订单')).toContain('查询失败');
  });

  it('六因分类不动（idle/empty/filtered/forbidden/failed 既有断言保持）', () => {
    expect(emptyText('empty', { subject: '验收记录' })).toBe('暂无验收记录');
    expect(emptyText('idle', { subject: 'X' })).toContain('尚未查询');
    expect(emptyText('filtered', { subject: '工单' })).toContain('当前条件下');
    expect(emptyText('forbidden', { subject: '工资条' })).toContain('无权');
  });
});

describe('H06 §2.2 LiveList query 变化回第 1 页 + 空态主语参数化', () => {
  it('query/extra 变化时 setPage(1)（切工作范围不残留旧页码）', () => {
    expect(LIVE_SRC).toMatch(/useEffect\(\(\) => \{\s*setPage\(1\);\s*\}, \[queryKey\]\)/);
  });

  it('空态 subject 参数化（不再写死「数据」，缺省兜底）', () => {
    expect(LIVE_SRC).toContain('emptySubject');
    expect(LIVE_SRC).not.toContain("emptyText('empty', { subject: '数据' })");
  });

  it('真值/分页常量不动（PAGE_SIZE=20）', () => {
    expect(LIVE_SRC).toContain('const PAGE_SIZE = 20;');
  });
});

describe('H06 §2.3 PageEmptyHint 中性话（不臆断数据为空）', () => {
  it('HINT_TEXT 不再同时断言「数据为空」', () => {
    expect(HINT_SRC).not.toMatch(/HINT_TEXT\s*=\s*'[^']*数据为空/);
    expect(HINT_SRC).toContain('请确认筛选条件');
  });
});
