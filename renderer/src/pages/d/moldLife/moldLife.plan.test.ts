import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MoldLifePage, type MoldLifeApi, type MoldLifeRecord } from './moldLife.js';

/**
 * D-66 删壳前置校验（2026-12-09）：
 * 演示壳 MoldLifeDemo 有「维护安排预览」（日期+内容输入），正式页必须有，否则删壳就是功能丢失。
 */
const sample: MoldLifeRecord[] = [
  {
    id: 'm1',
    moldCode: 'MJ-2026-031',
    moldName: '6063 型材挤压模',
    usageCount: 8000,
    maxUsageCount: 10000,
    lastMaintainedAt: '2026-11-25',
    status: 'active',
  },
];

const api: MoldLifeApi = { async listMoldLife() { return sample; } };

describe('MoldLifePage · 维护安排预览（补回演示壳功能）', () => {
  it('渲染出维护安排预览区块与两个输入', () => {
    const html = renderToStaticMarkup(React.createElement(MoldLifePage, { api }));
    expect(html).toContain('data-testid="mold-life-plan"');
    expect(html).toContain('data-testid="mold-life-plan-date"');
    expect(html).toContain('data-testid="mold-life-plan-work"');
    expect(html).toContain('计划维护日期');
    expect(html).toContain('维护内容');
    // 不得越权：预览不创建维护任务
    expect(html).toContain('不创建维护任务');
  });

  it('原有骨架未被破坏（页头标题仍在；表格在取数后渲染，SSR 为 loading 态属正常）', () => {
    const html = renderToStaticMarkup(React.createElement(MoldLifePage, { api }));
    expect(html).toContain('data-testid="mold-life-page"');
    expect(html).toContain('模具使用与维护');
  });
});
