import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import QualityScopeWorkspace, { QS_NODE_STEPS, QS_STEPPER_GOAL, QS_STEPPER_HINT } from './QualityScopeWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'QualityScopeWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useQualityScope.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'QualityScopeReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N36 · QLT-03 免检与件质量（#/page/quality-scope）
describe('N36 顶部节点条（免检四节点，当前=免检范围）', () => {
  it('节点定义：当前第 1 节点，四节点顺序与口径', () => {
    expect(QS_NODE_STEPS.map(s => s.label)).toEqual(['免检范围', '免检依据', '件质量', '观察与尝试']);
    expect(QS_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([1]);
    expect(QS_STEPPER_GOAL).toBe('免检范围 → 免检依据 → 件质量 → 观察与尝试');
    expect(QS_STEPPER_HINT).toContain('187');
  });

  it('首屏渲染节点条：当前节点 1/4、只读说明', () => {
    const html = renderToStaticMarkup(<QualityScopeWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 1/4');
    expect(html).toContain('aria-current="step"');
  });
});

describe('N36 免检与件质量真数据核对区（读真端点）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<QualityScopeWorkspace />);
    expect(html).toContain('data-testid="quality-scope-review"');
    expect(html).toContain('免检与件质量真数据');
    expect(html).toContain('正在核对免检与件质量真数据');
  });

  it('保留原真口径与办理能力（免检范围/件质量记录页签 + 填免检范围）', () => {
    expect(ENTRY_SRC).toContain('ScopeDraft');
    expect(ENTRY_SRC).toContain('免检范围');
    const html = renderToStaticMarkup(<QualityScopeWorkspace />);
    expect(html).toContain('免检与件质量');
  });
});

describe('N36 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在免检目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/quality-scope-reality');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('quality-scope-reality');
  });

  it('核对面板只读：无写端点、不登记免检/件质量', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/exemption\/create|scope\/create|quality-scope\/create/);
    expect(PANEL_SRC).not.toContain('POST');
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(HOOK_SRC).not.toContain('DRILL-');
    expect(PANEL_SRC).not.toContain('DRILL-');
    for (const w of BANNED) {
      expect(HOOK_SRC).not.toContain(w);
      expect(PANEL_SRC).not.toContain(w);
    }
  });
});
