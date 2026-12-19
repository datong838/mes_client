import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MasterImportsWorkspace, { MI_NODE_STEPS, MI_STEPPER_GOAL } from './MasterImportsWorkspace';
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

  it('入口已挂 NodeStepper 与 MasterImportsRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={MI_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<MasterImportsRealityReview />');
    expect(ENTRY_SRC).toContain("from './MasterImportsRealityReview'");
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
    for (const label of ['法人真行', '场地真行', '暂存来源', '法人', '场地', '往来单位', '员工', '标签模板', '受控导入模板', '清单版', '清单项', '期初批次', '导入草稿', '退役申请']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.mi-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(MasterImportsWorkspace));
    expect(html).toContain('master-imports-reality-review');
    expect(html).toContain('node-stepper');
  });
});
