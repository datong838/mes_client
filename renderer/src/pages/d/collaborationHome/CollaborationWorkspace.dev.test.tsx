import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CollaborationRealityReview from './CollaborationRealityReview';
import { COLLAB_NODE_STEPS, COLLAB_STEPPER_GOAL } from './collaborationHome';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const HOOK_SRC = readSource('useCollaborationReality.ts');
const REVIEW_SRC = readSource('CollaborationRealityReview.tsx');
const ENTRY_SRC = readSource('collaborationHome.tsx');
const CSS_SRC = readSource('collaboration.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N66 PLN-03 跨岗协同（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(COLLAB_NODE_STEPS.length).toBe(4);
    expect(COLLAB_NODE_STEPS[0].state).toBe('current');
    expect(COLLAB_NODE_STEPS.map((s) => s.label)).toEqual(['交接事项', '承接认领', '跨岗办理', '关闭闭环']);
    expect(COLLAB_STEPPER_GOAL).toContain('交接事项');
  });

  it('入口已挂 NodeStepper 与 CollaborationRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={COLLAB_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<CollaborationRealityReview />');
    expect(ENTRY_SRC).toContain("from './CollaborationRealityReview'");
  });

  it('hook 接三个真实只读端点（含 collaboration/tasks，无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/collaboration-handoff-reality');
    expect(HOOK_SRC).toContain('/api/tnet/page/collaboration/tasks?pageSize=5');
    expect(HOOK_SRC).toContain('/api/tnet/page/orderSecondDelivery/list?pageSize=1');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"](POST|PUT|DELETE|PATCH)/i);
    expect(HOOK_SRC).not.toMatch(/\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 与 /api/tnet/page/collaboration/tasks（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/page/collaboration/tasks');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="collaboration-reality-review"');
    expect(REVIEW_SRC).toContain('跨岗协同真口径底数（只读核对）');
    for (const label of ['生产单', '产品规格', '收货单', '报价单', '采购单', '协作任务', '二次交付单']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.collab-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('SSR 首屏渲染出核对区且处于加载态', () => {
    const html = renderToStaticMarkup(<CollaborationRealityReview />);
    expect(html).toContain('data-testid="collaboration-reality-review"');
    expect(html).toContain('跨岗协同真口径底数（只读核对）');
    expect(html).toContain('正在读取交接真单与协同任务底数');
  });
});
