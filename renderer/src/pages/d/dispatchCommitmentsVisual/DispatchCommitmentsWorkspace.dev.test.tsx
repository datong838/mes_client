import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DispatchCommitmentsWorkspace, {
  DISPATCH_COMMITMENTS_NODE_STEPS, DISPATCH_STEPPER_GOAL, DISPATCH_STEPPER_HINT, DISPATCH_BOUNDARY,
  DISPATCH_ROUTE, DISPATCH_ACTIONS, DispatchCommitmentsDrawer,
} from './DispatchCommitmentsWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE_SRC = readFileSync(join(HERE, 'DispatchCommitmentsWorkspace.tsx'), 'utf-8');
const CSS_SRC = readFileSync(join(HERE, 'dispatchCommitments.css'), 'utf-8');
const HANDOFF_SRC = readFileSync(join(HERE, '../productionSourcesVisual/ProductionReleasedHandoff.tsx'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

// N15 · PLN-03 派工分解与资源材料承诺（#/page/dispatch-commitments）
// 真实读数（2026-12-17）：dispatch-commitments 71 条基线；
// dispatch-commitment-reality：assignments 4,766 / assignmentResources 0 / assignmentMaterials 0；
// schedule-drafts：1 条 SC-DRAFT-20261215-01 dispatched（派工单 PG-20261127/28/29-001，4,802 条派工项，4,766 条任务）。
describe('P30 派工页子链路去重与抽屉开发口径清除', () => {
  it('首屏不再渲染 4 节点子链路（含自指节点），边界句在页；常量导出保留供测试', () => {
    const html = renderToStaticMarkup(<DispatchCommitmentsWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('href="#/page/dispatch-commitments"');
    expect(html).toContain('data-testid="dispatch-boundary"');
    expect(DISPATCH_BOUNDARY).toContain('不重复派工、不再次预留材料、不登记开工');
    expect(PAGE_SRC).not.toContain('<NodeStepper steps={DISPATCH_COMMITMENTS_NODE_STEPS}');
    expect(html).toContain('计划与班组岗位 · 派工分解与资源材料承诺');
    // 常量导出保留（不渲染）
    expect(DISPATCH_COMMITMENTS_NODE_STEPS.map(s => s.label)).toEqual(['排程接收', '派工分解', '资源/材料承诺', '现场执行']);
    expect(DISPATCH_STEPPER_HINT).toContain('4,802');
    expect(DISPATCH_STEPPER_HINT).toContain('4,766');
    expect(DISPATCH_STEPPER_HINT).toContain('71');
  });

  it('抽屉三块业务化：数据从哪来/核对什么/不算什么，接口 UUID 字段名进技术折叠', () => {
    const html = renderToStaticMarkup(<DispatchCommitmentsDrawer onClose={() => {}} />);
    expect(html).toContain('data-testid="dispatch-commitments-drawer"');
    expect(html).toContain('数据从哪来');
    expect(html).toContain('办理前完整路线（6 步）');
    expect(html).toContain('三个动作的边界');
    expect(html).toContain('时限与数据边界');
    // 第一层业务话：无 /api / UUID / skippedWorkOps / 表名
    const visible = html.replace(/<details class="dispatch-original-tech">[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ');
    expect(visible).not.toContain('/api/');
    expect(visible).not.toContain('90bee8eb');
    expect(visible).not.toContain('skippedWorkOps');
    expect(visible).not.toContain('dispatch_order');
    expect(visible).not.toContain('SC-DRAFT-20261215-01');
    expect(visible).not.toContain('PG-20261127');
    expect(visible).not.toContain('DC-1');
    // 原标识在折叠内可查
    expect(html).toContain('dispatch-original-tech');
    expect(html).toContain('SC-DRAFT-20261215-01');
    expect(html).toContain('90bee8eb');
    expect(html).toContain('skippedWorkOps');
    expect(html).toContain('dispatch_order 3');
    expect(html).toContain('时限 / SLA 与岗位时限无真源，不设默认值');
    expect(DISPATCH_ROUTE).toHaveLength(6);
    expect(DISPATCH_ACTIONS).toHaveLength(3);
    for (const w of BANNED) expect(html).not.toContain(w);
  });

  it('抽屉按钮挂载在页头，默认关闭（首屏不渲染抽屉）', () => {
    const html = renderToStaticMarkup(<DispatchCommitmentsWorkspace />);
    expect(html).toContain('口径与来源');
    expect(html).toContain('dispatch-drawer-btn');
    expect(html).not.toContain('data-testid="dispatch-commitments-drawer"');
  });
});

describe('N15 页面首屏：真实底数与边界（默认已发布派工，不是设计器样张）', () => {
  it('展示派工范围说明、老库基线读取态、来源切换与真底数块', () => {
    const html = renderToStaticMarkup(<DispatchCommitmentsWorkspace />);
    expect(html).toContain('本页查询已发布派工，核对资源预约、材料预留和未完条件；不在此重复派工、领料或登记开工。');
    expect(html).toContain('dispatch-backlog');
    expect(html).toContain('正在读取现有数据派工承诺');
    expect(html).toContain('dispatch-source-switch');
    expect(html).toContain('本会话已发布派工');
    expect(html).toContain('查看独立条件案例');
    expect(html).toContain('派工任务与承诺真底数');
    expect(html).toContain('dispatch-reality-block');
    expect(html).toContain('排程方案 → 派工任务');
    expect(html).toContain('去排程台出方案');
    expect(html).toContain('同一条链路的不同阶段');
  });

  it('首屏不渲染独立条件案例工作区（不再依赖 designReview=1，也不默认展示样张/假筛选动作条）', () => {
    const html = renderToStaticMarkup(<DispatchCommitmentsWorkspace />);
    expect(html).not.toContain('工序衔接图与计划顺序');
    expect(html).not.toContain('独立派工读取范围');
    expect(html).not.toContain('待核对');
    expect(html).not.toContain('保存草稿');
    expect(html).not.toContain('dispatch-demo-settings');
    // 无原排程释放时，内嵌「本单派工接收」只留空态说明，不展示接单岗位/权限勾选（避免冗余办理假象）
    expect(html).toContain('本批还没有原排程释放');
    expect(html).not.toContain('本次接单岗位');
    expect(html).not.toContain('核对本岗读取与接单权限');
    for (const w of BANNED) expect(html).not.toContain(w);
  });

  it('源码接线：直连真实端点、去掉 DesignTool、派工分量空集不补零', () => {
    expect(PAGE_SRC).toContain('/api/tnet/');
    expect(PAGE_SRC).toContain('schedule-drafts/${encodeURIComponent(plan.id)}/status');
    expect(PAGE_SRC).toContain('schedule-drafts/${encodeURIComponent(plan.id)}/publish');
    expect(PAGE_SRC).toContain('useDispatchReality');
    expect(PAGE_SRC).toContain('useDispatchBacklog');
    expect(PAGE_SRC).not.toContain('DesignTool');
    expect(PAGE_SRC).not.toContain('poolChoice');
    expect(PAGE_SRC).toContain('本页不展示空集样张任务，也不把未知补成 0 冒充已承诺。');
    // 独立条件案例工作区保留在显式切换分支，仍走真实读取规则（不隐藏、不删能力）
    expect(PAGE_SRC).toContain("sourceMode==='independent'");
    expect(PAGE_SRC).toContain('IndependentDispatchCommitmentsWorkspace');
    for (const w of BANNED) expect(PAGE_SRC).not.toContain(w);
  });

  it('ProductionReleasedHandoff 已解包设计工具且根标签为 section（不嵌套 main）', () => {
    expect(HANDOFF_SRC).not.toContain('DesignTool');
    expect(HANDOFF_SRC).toContain('<section className="sources-workspace intake-workspace actual-handoff">');
    expect(HANDOFF_SRC).toContain('sources-design-block');
    expect(HANDOFF_SRC).not.toContain('演示');
  });

  it('N15 紧凑样式与抽屉/真底数样式已落盘（蓝系、含窄屏规则）', () => {
    expect(CSS_SRC).toContain('.dispatch-workspace.dispatch-compact');
    expect(CSS_SRC).toContain('.dispatch-head-actions');
    expect(CSS_SRC).toContain('.dispatch-backlog');
    expect(CSS_SRC).toContain('.dispatch-reality-block .sources-facts');
    expect(CSS_SRC).toContain('.dispatch-drawer');
    expect(CSS_SRC).toContain('@media(max-width:820px)');
    expect(CSS_SRC).toContain('#27489c');
  });
});
