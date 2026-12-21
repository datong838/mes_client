import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ProductionRemainderWorkspace, { PL_NODE_STEPS, PL_STEPPER_GOAL, PL_STEPPER_HINT, PL_BOUNDARY } from './ProductionRemainderWorkspace';
import { InPageStepBar } from '../../../components/visualShared/InPageStepBar';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ProductionRemainderWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useRemainderReality.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'RemainderRealityReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// P28 · 余量重排、关闭与重开（#/page/production-remainder）
// 子链路含跨域「现场交接」+ 换名整条不画；原始记录业务标签优先、技术字段进二级折叠；0 值给口径句；AI 保持。
describe('P28 子链路去重与字段名业务化（余量页）', () => {
  it('首屏不再渲染子链路节点条；导出常量保留供测试但不渲染', () => {
    const html = renderToStaticMarkup(<ProductionRemainderWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="remain-boundary"');
    expect(PL_BOUNDARY).toContain('现场占用');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(PL_NODE_STEPS.map(s => s.label)).toEqual(['余量核对', '余量重排', '关闭/恢复', '现场交接']);
    expect(PL_STEPPER_HINT).toContain('11,149');
    expect(PL_STEPPER_HINT).toContain('6,924,064');
  });

  it('原始记录折叠项业务标签优先，技术字段与 JSON 进二级折叠', () => {
    // 原始记录折叠在结果/来源抽屉内渲染，SSR 首屏不含；以源码断言结构存在
    expect(ENTRY_SRC).toContain('remain-original-biz');
    expect(ENTRY_SRC).toContain('查看技术字段与原值');
    expect(ENTRY_SRC).toContain('remain-original-tech');
    expect(ENTRY_SRC).toContain('当时状态记录');
    expect(ENTRY_SRC).toContain('原可处理余量');
    expect(ENTRY_SRC).toContain('JSON.stringify(data,null,2)');
  });

  it('6 数字卡 0 值口径句与剩余能力保留', () => {
    const html = renderToStaticMarkup(<ProductionRemainderWorkspace />);
    expect(html).toContain('余量重排、关闭与重开');
    expect(PANEL_SRC).toContain('这些 0 是现有数据确实没有办理记录');
    expect(PANEL_SRC).toContain('remainder-zero-note');
    // AI 折叠块与组件保持原样（本方案不改）
    expect(ENTRY_SRC).toContain('AI 辅助核对 · 余量处理');
    expect(ENTRY_SRC).toContain('AiWorkspaceReview');
  });
});

describe('N16 余量处理明细当前记录核对区（读真端点，不拿合成案例当余量结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ProductionRemainderWorkspace />);
    expect(html).toContain('data-testid="remainder-reality-review"');
    expect(html).toContain('余量处理明细当前记录');
    expect(html).toContain('正在核对余量处理明细口径');
  });

  it('保留原真口径与办理能力（余量明细/backlog/四动作页签）', () => {
    expect(ENTRY_SRC).toContain('useRemainderBacklog');
    expect(ENTRY_SRC).toContain('remain-review');
    const html = renderToStaticMarkup(<ProductionRemainderWorkspace />);
    expect(html).toContain('余量重排、关闭与重开');
    expect(html).toContain('查看余量办理');
  });
});

describe('R19 步骤条与当前事项联动（不再只切自身高亮）', () => {
  it('受控 active：选中段由页面传入（默认事项是关闭，亮第 3 段）', () => {
    const steps = PL_NODE_STEPS.map((s, i) => ({ no: i + 1, label: s.label, hint: s.hint }));
    const html = renderToStaticMarkup(<InPageStepBar steps={steps} active={2} />);
    const sel = [...html.matchAll(/aria-selected="(true|false)"/g)].map(m => m[1]);
    expect(sel).toEqual(['false', 'false', 'true', 'false']);
  });

  it('页面按事项动作/页签派生选中段，并接管点选', () => {
    expect(ENTRY_SRC).toContain('active={activeStep}');
    expect(ENTRY_SRC).toContain('onSelect={goStep}');
    expect(ENTRY_SRC).toContain("const stepByAction={capture:0,change:1,close:2,reopen:2}");
    expect(ENTRY_SRC).toContain("const activeStep=tab==='resources'?3:(stepByAction[t.action]??0)");
  });
});

describe('N16 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在余量目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/production-remainder-reality');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useRemainderBacklog');
  });

  it('核对面板只读：无写端点、不登记重排/关闭', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/changeRemainder|closeRemainder|reopenRemainder/);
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
