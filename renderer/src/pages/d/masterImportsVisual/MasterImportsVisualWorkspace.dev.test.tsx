import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MasterImportsWorkspace, { MI_NODE_STEPS, MI_STEPPER_GOAL, MI_BOUNDARY, MI_STEP_TABS } from './MasterImportsWorkspace';
import MasterImportsRealityReview from './MasterImportsRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('MasterImportsWorkspace.tsx');
const REVIEW_SRC = readSource('MasterImportsRealityReview.tsx');
const HOOK_SRC = readSource('useMasterImportsReality.ts');
const CSS_SRC = readSource('masterImports.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N58 ADM-02 主资料与受控导入（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(MI_NODE_STEPS.length).toBe(4);
    expect(MI_NODE_STEPS[0].state).toBe('current');
    expect(MI_NODE_STEPS.map((s) => s.label)).toEqual(['主资料', '受控导入', '期初批次', '退役']);
    expect(MI_STEPPER_GOAL).toContain('主资料');
  });

  it('P51 R35 甲档：死子链路不再渲染，4 段可点步骤条 + 边界句在页；MasterImportsRealityReview 保留', () => {
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
    expect(ENTRY_SRC).not.toContain('NodeStepper steps={MI_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('MI_STEP_TABS');
    expect(ENTRY_SRC).toContain('aria-label="本页办理步骤"');
    expect(ENTRY_SRC).toContain('mi-step-tabs');
    expect(ENTRY_SRC).toContain('<MasterImportsRealityReview />');
    expect(ENTRY_SRC).toContain("from './MasterImportsRealityReview'");
    expect(MI_STEP_TABS.map((t) => `${t.no}. ${t.label}`)).toEqual(['1. 主资料', '2. 受控导入', '3. 期初批次', '4. 退役']);
    expect(MI_BOUNDARY).toContain('写动作尚未开放');
    const html = renderToStaticMarkup(React.createElement(MasterImportsWorkspace));
    expect(html).not.toContain('data-node-stepper');
    expect(html).toContain('data-testid="mi-boundary"');
    expect(html).toContain('本页办理步骤');
    expect((html.match(/role="tab"/g) || []).length).toBe(4);
    expect((html.match(/aria-selected="true"/g) || []).length).toBe(1);
    expect(html).toContain('1. 主资料');
    expect(html).toContain('4. 退役');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['master-imports-board', '五动作无写入服务', '新库无写入端点', '写端点', ' 400', '真口径', '只做只读核对', '真库']) expect(txt).not.toContain(w);
    expect(ENTRY_SRC).toContain('DesignTool');
  });

  it('hook 接两个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/masterImports');
    expect(HOOK_SRC).toContain('/api/tnet/page/master-imports-board');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('样张残留清理：入口不再含 fixtures.json 字样（verify10）', () => {
    expect(ENTRY_SRC).not.toContain('fixtures.json');
    expect(HOOK_SRC).not.toContain('fixtures.json');
    expect(REVIEW_SRC).not.toContain('fixtures.json');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="master-imports-reality-review"');
    expect(REVIEW_SRC).toContain('主资料与受控导入当前记录（只读查看）');
    for (const label of ['法人记录', '场地记录', '暂存来源', '法人', '场地', '往来单位', '员工', '标签模板', '受控导入模板', '清单版', '清单项', '期初批次', '导入草稿', '退役申请']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.mi-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含 4 段可点步骤条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(MasterImportsWorkspace));
    expect(html).toContain('master-imports-reality-review');
    expect(html).not.toContain('node-stepper');
    expect(html).toContain('mi-boundary');
    expect(html).toContain('mi-step-tabs');
  });
});
