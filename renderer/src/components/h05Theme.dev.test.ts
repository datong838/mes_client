import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { ProtoStatus } from './ProtoLayout';

const HERE = dirname(fileURLToPath(import.meta.url));
const CSS_SRC = readFileSync(join(HERE, '..', 'styles', 'prototype.css'), 'utf-8');
const APPSHELL_SRC = readFileSync(join(HERE, 'AppShell.tsx'), 'utf-8');

/**
 * H05 · 版式壳与状态色收敛（方案《共享组件域-版式壳状态色收敛-详细技术方案-20261219》）
 * ① 状态色去绿改蓝（§2.1：绿圆点/绿徽标 → 蓝系，语义靠文字标签保留）；
 * ② AppShell 占位裸值中性化（§2.2）；③ eyebrow 源头约束（§2.3，S01 stripDomainCode 已承接）。
 */

describe('H05 §2.1 状态色去绿改蓝（全站一次改）', () => {
  it('--success 变量改蓝系（原 #16835b hue≈158 落禁绿区间）', () => {
    expect(CSS_SRC).not.toContain('--success:#16835b');
    expect(CSS_SRC).toMatch(/--success:#27489c/);
  });

  it('.dot.green / .badge.success / .check-state.verified / .success-heading 绿系改蓝系', () => {
    // 绿底绿字清零（#effbf5 淡绿底 / #cbeadb 绿描边 / #287754 深绿字）
    expect(CSS_SRC).not.toContain('#effbf5');
    expect(CSS_SRC).not.toContain('#cbeadb');
    expect(CSS_SRC).not.toContain('#287754');
    expect(CSS_SRC).not.toContain('.success-heading{display:flex;align-items:center;gap:12px;color:#16835b');
    expect(CSS_SRC).not.toContain('.notice.positive{background:#f0faf5;border-color:#cce7d8;color:#287754}');
  });

  it('禁绿全量：CSS 无 hue 95–200 的绿色色值（#22c55e/#16a34a/#16835b/#0f766e 等）', () => {
    expect(CSS_SRC).not.toMatch(/#22c55e|#16a34a|#16835b|#10b981|#0f766e|#047857|#287754/i);
  });

  it('ProtoStatus tone=green 映射蓝点（组件层语义保留，颜色统一蓝）', () => {
    const html = renderToStaticMarkup(
      React.createElement(ProtoStatus, { items: [{ label: '已完成', value: '24 项', tone: 'green' }] })
    );
    expect(html).toContain('已完成');
    expect(html).toContain('24 项');
    // tone green → 渲染 dot blue（蓝点）
    expect(html).toMatch(/class="dot blue"/);
    expect(html).not.toMatch(/class="dot green"/);
  });
});

describe('H05 §2.2 AppShell 占位裸值中性化', () => {
  it('无租户兜底不再显示「一厂」占位（改为中性口径）', () => {
    expect(APPSHELL_SRC).not.toContain("tenantName || '一厂'");
  });

  it('头像缺省不用破折号裸值（中性占位）', () => {
    expect(APPSHELL_SRC).not.toContain("login.person.slice(0, 1) : '—'");
  });
});

describe('H05 §2.3 eyebrow 源头约束（S01 已承接，登记）', () => {
  it('ProtoLayout eyebrow 渲染出口已做脱码（S01 stripDomainCode）', () => {
    const PROTO_SRC = readFileSync(join(HERE, 'ProtoLayout.tsx'), 'utf-8');
    expect(PROTO_SRC).toContain('stripDomainCode');
  });
});
