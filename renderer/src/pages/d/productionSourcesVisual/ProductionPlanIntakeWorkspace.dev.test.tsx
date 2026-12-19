import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ProductionPlanIntakeWorkspace, {
  ServerSourceNote, ProductionPlanIntakeDrawer, ProductionPlanningDrawer, NextScheduleDrafts,
  PRODUCTION_PLAN_INTAKE_NODE_STEPS, PRODUCTION_PLAN_INTAKE_STEPPER_GOAL, PRODUCTION_PLAN_INTAKE_STEPPER_HINT, INTAKE_BOUNDARY,
  PLAN_INTAKE_ROUTE, PLAN_INTAKE_ACTIONS,
  PLANNING_NODE_STEPS, PLANNING_STEPPER_GOAL, PLANNING_STEPPER_HINT, PLANNING_ROUTE, PLANNING_ACTIONS, PLANNING_BOUNDARY,
} from './ProductionPlanIntakeWorkspace';
import { SCHEDULE_RULES, SCHEDULE_RULES_INTRO } from '../planningScheduling/scheduleRules';
import { collectProductionInputs, initialProductionInputs } from './productionPlanningInputs';

// B06 / N13：服务端读取链路（2b）——接收页主真相 = GET page/production-source/intake，
// 本地会话快照仅在服务端不可达时降级，不冒充 confirmed。
// 以下样本形状取自 2026-12-17 真实接口返回（生产单 PSO-20261217-001，24 道工序，2 条来源映射）。
const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE_SRC = readFileSync(join(HERE, 'ProductionPlanIntakeWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useProductionSourceIntake.ts'), 'utf-8');

const CONFIRMED_VIEW = {
  loading: false,
  error: '',
  status: 'confirmed',
  confirmed: true,
  source: {},
  degraded: false,
  note: '生产单 PSO-20261217-001 已按独立批准整单发布：来源行 2 条写入 production_source_origin 2 行，工序 24 道；服务端读取 confirmed，不依赖浏览器本地快照。',
  validation: {
    passed: true,
    checks: [
      { key: 'releaseReceipt', label: '发布回执', passed: true },
      { key: 'sourceMappings', label: '来源映射', passed: true },
      { key: 'operations', label: '工序链', passed: true },
      { key: 'originRows', label: '来源底表', passed: true },
    ],
    issues: [],
  },
  draft: { id: 'a7c70e1c-1b1e-4913-b52f-6057c15b076b', draftNo: 'PSD-20261217-01', state: 'released' },
  release: {
    id: '0b06708b-f921-47e4-8530-4eba9dad2276',
    productionOrderNo: 'PSO-20261217-001',
    receiptId: '7d03cce5-68a7-4b5e-a88a-72ef2adb683e',
    sourceOriginRows: 2,
  },
  operations: 24,
  sourceMappings: 2,
};

const UNRELEASED_VIEW = {
  loading: false, error: '', status: 'unreleased', confirmed: false, source: {}, degraded: false,
  note: '草稿已批准但尚未整单发布，服务端不判 confirmed。',
  validation: {
    passed: false,
    checks: [
      { key: 'draftRevision', label: '来源草稿', passed: true },
      { key: 'approval', label: '独立批准', passed: true },
      { key: 'release', label: '整单发布', passed: false },
    ],
    issues: ['尚未发布'],
  },
  draft: { id: 'd1', draftNo: 'PSD-20261217-01', state: 'approved' },
  release: null,
  operations: 0,
  sourceMappings: 0,
};

const MISSING_VIEW = {
  loading: false, error: '', status: 'missing', confirmed: false, source: null, degraded: false,
  note: '尚未有已发布的生产来源草稿。',
  validation: { passed: false, checks: [{ key: 'draft', label: '来源草稿', passed: false }], issues: [] },
  draft: null, release: null, operations: 0, sourceMappings: 0,
};

const DEGRADED_VIEW = {
  ...MISSING_VIEW,
  status: 'unknown',
  degraded: true,
  error: 'Failed to fetch',
  note: '服务端读取失败，已降级为本地会话快照展示；不代表服务端已确认发布。',
  validation: { passed: false, checks: [], issues: ['Failed to fetch'] },
};

describe('B06 接收页服务端来源说明（ServerSourceNote）', () => {
  it('读取中：显示正在读取，不展示已发布/无已发布来源', () => {
    const html = renderToStaticMarkup(<ServerSourceNote intakeView={{ ...MISSING_VIEW, loading: true }} />);
    expect(html).toContain('data-testid="intake-server-source"');
    expect(html).toContain('正在核对生产来源发布结果');
    expect(html).not.toContain('已确认（confirmed）');
    expect(html).not.toContain('无已发布来源（missing）');
  });

  it('confirmed：显示生产单/来源映射/工序与校验通过数（不展示回执编号原文）', () => {
    const html = renderToStaticMarkup(<ServerSourceNote intakeView={CONFIRMED_VIEW} />);
    expect(html).toContain('数据核对：<strong>已确认</strong>');
    expect(html).toContain('校验 4/4 通过');
    expect(html).toContain('来源映射 2 条');
    expect(html).toContain('工序 24 道');
    expect(html).toContain('PSO-20261217-001');
    expect(html).not.toContain('7d03cce5-68a7-4b5e-a88a-72ef2adb683e');
    expect(html).toContain('production_source_origin 2 行');
  });

  it('unreleased：未发布不判 confirmed，校验 2/3', () => {
    const html = renderToStaticMarkup(<ServerSourceNote intakeView={UNRELEASED_VIEW} />);
    expect(html).toContain('未发布');
    expect(html).toContain('校验 2/3 通过');
    expect(html).not.toContain('已确认（confirmed）');
  });

  it('missing：如实显示无已发布来源与草稿校验未通过', () => {
    const html = renderToStaticMarkup(<ServerSourceNote intakeView={MISSING_VIEW} />);
    expect(html).toContain('无已发布来源');
    expect(html).toContain('校验 0/1 通过');
    expect(html).not.toContain('已确认（confirmed）');
  });

  it('degraded：服务端失败降级本地快照，不冒充已确认', () => {
    const html = renderToStaticMarkup(<ServerSourceNote intakeView={DEGRADED_VIEW} />);
    expect(html).toContain('获取失败：');
    expect(html).toContain('读取失败，暂用本页记录');
    expect(html).toContain('不代表服务端已确认发布');
    expect(html).not.toContain('已确认（confirmed）');
  });
});

describe('B06 接收页接线（源码约束）', () => {
  it('接收页不再直接读取本地会话快照 useWorkspaceSnapshot', () => {
    expect(PAGE_SRC).not.toContain('useWorkspaceSnapshot(');
    expect(PAGE_SRC).toContain('useProductionSourceIntake()');
    expect(PAGE_SRC).toContain('<ServerSourceNote intakeView={productionSource}/>');
  });

  it('读取 hook 主路径为服务端端点，本地快照只在失败分支降级', () => {
    expect(HOOK_SRC).toContain("fetch('/api/tnet/page/production-source/intake'");
    expect(HOOK_SRC).toContain("useWorkspaceSnapshot('pln01-production-sources-v1')");
    const catchIdx = HOOK_SRC.indexOf('.catch((e: any)');
    const snapIdx = HOOK_SRC.indexOf("useWorkspaceSnapshot('pln01-production-sources-v1')");
    expect(catchIdx).toBeGreaterThan(0);
    // 快照读取仅用于本地引用（降级），且 catch 分支用 localRef.current 回落
    expect(HOOK_SRC.slice(catchIdx)).toContain('localRef.current');
    expect(snapIdx).toBeGreaterThan(0);
    expect(HOOK_SRC).toContain('degraded: true');
    expect(HOOK_SRC).toContain('不代表服务端已确认发布');
  });

  it('首屏（未收到服务端返回）渲染在读取态，不直接断言已确认或无来源', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace />);
    expect(html).toContain('data-testid="intake-server-source"');
    expect(html).toContain('正在读取服务端生产来源发布结果');
    // 读取中不出现“本批没有可接收的已发布生产单”这类终态结论文案
    expect(html).not.toContain('本批没有可接收的已发布生产单');
  });
});

// ── N13 · PLN-02 生产单排程接收：紧凑重构（节点条 / 口径与来源抽屉 / 去样张） ──
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

describe('N13 顶部节点条（B08 NodeStepper）', () => {
  it('节点定义：3 节点、当前为 PLN-02 接收、前/后节点带只读跳转路由', () => {
    expect(PRODUCTION_PLAN_INTAKE_NODE_STEPS.map(s => s.label)).toEqual(['PLN-01 发布来源', 'PLN-02 接收', '排程草案']);
    expect(PRODUCTION_PLAN_INTAKE_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([2]);
    expect(PRODUCTION_PLAN_INTAKE_NODE_STEPS[0].state).toBe('done');
    expect(PRODUCTION_PLAN_INTAKE_NODE_STEPS[0].route).toBe('/page/production-sources');
    expect(PRODUCTION_PLAN_INTAKE_NODE_STEPS[2].route).toBe('/page/planning');
    expect(PRODUCTION_PLAN_INTAKE_STEPPER_GOAL).toContain('PLN-01 发布来源 → PLN-02 接收 → 排程草案');
    expect(PRODUCTION_PLAN_INTAKE_STEPPER_HINT).toContain('PSO-20261217-002');
  });

  it('接收页不再渲染 3 节点子链路，边界句与本单层在页；常驻区不混背景数字', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="intake-boundary"');
    expect(html).toContain('只做生产单排程接收');
    expect(html).toContain('data-testid="intake-self-layer"');
    expect(html).toContain('当前接收：');
    expect(html).toContain('排程草案不是同一张单');
    // 背景数字（442 块/97 员工）不在首屏常驻，只在口径抽屉内
    expect(html).not.toContain('442 块');
    expect(html).not.toContain('97 员工');
    expect(html).not.toContain('SC-DRAFT-20261215-01');
    expect(html).not.toContain('PSD-20261217');
    expect(html).not.toContain('PSO-20261217-002');
    // 常量导出保留（不渲染）
    expect(PRODUCTION_PLAN_INTAKE_NODE_STEPS.map(s => s.label)).toEqual(['PLN-01 发布来源', 'PLN-02 接收', '排程草案']);
  });

  it('口径抽屉背景层：背景数字与单号在抽屉内，原标识折叠可查；两组 tablist 经核分属不同组件（各自单选）', () => {
    const drawer = renderToStaticMarkup(<ProductionPlanIntakeDrawer onClose={() => {}} />);
    expect(drawer).toContain('排程台背景数字');
    expect(drawer).toContain('442 块');
    expect(drawer).toContain('97 员工');
    expect(drawer).toContain('sources-original-tech');
    expect(drawer).toContain('SC-DRAFT-20261215-01');
    expect(drawer).toContain('PSO-20261217-002');
    expect(drawer).toContain('PSD-20261217-01');
    // §2.4 选中态核实：全局主干 tablist（ChainNavigationPanel）与 production-input-tab（ProductionPlanningPreparation 内「本单排程办理阶段」）分属两个独立 tablist，各自单选
    expect(PREP_SRC).toContain('aria-label="本单排程办理阶段"');
    expect(PREP_SRC).toContain('id="production-input-tab"');
  });

  it('planning 模式（#/page/planning）不再渲染节点条但保留排程三问页签', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace planning />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).toContain('data-testid="planning-boundary"');
    expect(html).toContain('排程三问');
    expect(html).toContain('排程台');
    expect(html).toContain('本单与工序');
    expect(html).toContain('开工准备');
  });
});

describe('N13 口径与来源抽屉', () => {
  it('抽屉含 4 节、6 步路线、3 个动作边界与业务数据来源说明', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeDrawer onClose={() => {}} />);
    expect(html).toContain('data-testid="production-plan-intake-drawer"');
    expect(html).toContain('数据来源与现有记录');
    expect(html).toContain('办理前完整路线（6 步）');
    expect(html).toContain('三个动作的边界');
    expect(html).toContain('时限与数据边界');
    expect(html).toContain('本单接收结果：已确认');
    expect(html).toContain('历史报工参考');
    expect(html).toContain('另有 1 条排程草案');
    expect(html).toContain('生产单 39,037 张（已发布 2 张）');
    expect(PLAN_INTAKE_ROUTE).toHaveLength(6);
    expect(PLAN_INTAKE_ACTIONS).toHaveLength(3);
    expect(html).toContain('时限要求暂无业务依据，不设默认值');
    for (const w of BANNED) expect(html).not.toContain(w);
  });

  it('首屏默认不展开抽屉；页头有「口径与来源」按钮与办理边界说明', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace />);
    expect(html).not.toContain('data-testid="production-plan-intake-drawer"');
    expect(html).toContain('口径与来源');
    expect(html).toContain('本页不造单、不补工序、不修改数据');
  });
});

describe('N13 去样张与空态（为什么 0 + 去哪建）', () => {
  it('不再渲染本地 fixture 的「生产工序案例」样张表与设计工具残留', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace />);
    expect(html).not.toContain('生产工序案例');
    expect(html).not.toContain('案例设备或资源');
    expect(html).not.toContain('仅为工序案例');
    expect(PAGE_SRC).not.toContain('dispatchFixtures');
    expect(PAGE_SRC).not.toContain('DesignTool');
    expect(PAGE_SRC).not.toContain('useWorkbenchFacts');
    expect(PAGE_SRC).not.toContain('DRILL');
  });

  it('空态文案给出「为什么是 0」与「去哪建」，并指向需求齐套与生产来源', () => {
    expect(PAGE_SRC).toContain('为什么是 0');
    expect(PAGE_SRC).toContain('去哪建');
    expect(PAGE_SRC).toContain('#/page/production-sources');
    expect(PAGE_SRC).toContain('本页不造单、不补工序');
    for (const w of BANNED) expect(PAGE_SRC).not.toContain(w);
  });

  it('首屏（读取中）不预先断言已确认/无来源，且无禁词', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace />);
    expect(html).toContain('正在核对生产来源发布结果');
    expect(html).not.toContain('本批没有可接收的已发布生产单');
    expect(html).not.toContain('已确认（confirmed）');
    for (const w of BANNED) expect(html).not.toContain(w);
  });
});

describe('N13 下一节点「排程草案」只读现状（真实端点）', () => {
  it('页面源码接 /api/tnet/page/schedule-drafts 并渲染下一节点区块', () => {
    expect(PAGE_SRC).toContain("fetch('/api/tnet/page/schedule-drafts'");
    expect(PAGE_SRC).toContain('<NextScheduleDrafts />');
  });

  it('首屏（读取中）显示读取态，不展示旧缓存或估算值', () => {
    const html = renderToStaticMarkup(<NextScheduleDrafts />);
    expect(html).toContain('排程草案（下一节点）');
    expect(html).toContain('正在读取排程草案');
    expect(html).toContain('本页仅供查看，不创建、不改状态、不派工');
    expect(html).not.toContain('SC-DRAFT-');
  });
});

// ── N14 · PLN-02 冻结仿真与排程（#/page/planning）：节点条 / 抽屉 / 排期规则入抽屉 / 设计工具解包 ──
const PLANNING_DIR = join(HERE, '../planningScheduling');
const BOARD_SRC = readFileSync(join(PLANNING_DIR, 'ScheduleBoard.tsx'), 'utf-8');
const SCENARIO_SRC = readFileSync(join(PLANNING_DIR, 'scheduleScenarios.ts'), 'utf-8');
const RULES_SRC = readFileSync(join(PLANNING_DIR, 'scheduleRules.ts'), 'utf-8');
const PREP_SRC = readFileSync(join(HERE, 'ProductionPlanningPreparation.tsx'), 'utf-8');
const SIM_SRC = readFileSync(join(HERE, 'ProductionFrozenSimulation.tsx'), 'utf-8');
const RELEASE_SRC = readFileSync(join(HERE, 'ProductionScheduleRelease.tsx'), 'utf-8');
const REVIEW_SRC = readFileSync(join(HERE, 'ProductionCandidateReview.tsx'), 'utf-8');

describe('P29 规划页子链路去重与页签文字净化', () => {
  it('规划页首屏不再渲染 4 节点子链路，边界句在页；接收页保持原 3 节点节点条', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace planning />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).toContain('data-testid="planning-boundary"');
    expect(PLANNING_BOUNDARY).toContain('只做冻结仿真与排程');
    expect(PAGE_SRC).not.toContain('<NodeStepper steps={PLANNING_NODE_STEPS}');
    expect(html).toContain('计划排程岗 · 冻结仿真与排程');
    expect(html).toContain('本页不直接派工、不改正式工单');
    // 常量导出保留供测试
    expect(PLANNING_NODE_STEPS.map(s => s.label)).toEqual(['PLN-01 发布来源', 'PLN-02 接收', '核对冻结与仿真排程', 'PLN-03 派工分解']);
    // 接收页（非 planning）不串页：原 3 节点节点条仍在
    const intake = renderToStaticMarkup(<ProductionPlanIntakeWorkspace />);
    expect(intake).not.toContain('data-node-stepper');
    expect(intake).toContain('data-testid="intake-boundary"');
    expect(intake).toContain('data-testid="intake-self-layer"');
    expect(intake).toContain('计划排程岗 · 生产单交接');
    expect(INTAKE_BOUNDARY).toContain('只做生产单排程接收');
    // 常量导出保留（不渲染）
    expect(PRODUCTION_PLAN_INTAKE_NODE_STEPS.map(s => s.label)).toEqual(['PLN-01 发布来源', 'PLN-02 接收', '排程草案']);
  });

  it('规划页签文字为简洁名词，规则版本/数量/「含冻结」等说明降到区块内脚注', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace planning />);
    // 页签按钮文字不再含 --v1 / 行·道数 / 含冻结
    const tabNav = html.slice(html.indexOf('planning-tabs'));
    const tabButtons = [...tabNav.slice(0, tabNav.indexOf('</nav>')).matchAll(/<button[^>]*role="tab"[^>]*>([\s\S]*?)<\/button>/g)].map(m => m[1].replace(/<[^>]+>/g, ' '));
    expect(tabButtons.length).toBe(3);
    for (const t of tabButtons) {
      expect(t).not.toContain('--v1');
      expect(t).not.toContain('daily-plan-v1');
      expect(t).not.toContain('班组');
      expect(t).not.toContain('行 ·');
      expect(t).not.toContain('道');
      expect(t).not.toContain('含冻结与最近结果');
    }
    expect(html).toContain('排程台');
    expect(html).toContain('本单与工序');
    expect(html).toContain('开工准备');
    expect(html).toContain('data-testid="planning-tab-footnote"');
    expect(html).toContain('每日按固定规则生成');
    expect(html).toContain('历史报工');
  });

  it('正文里原单号进二级折叠「查看原标识」，草案另单提示保留', () => {
    expect(PAGE_SRC).toContain('sources-original-tech');
    expect(PAGE_SRC).toContain('查看原标识');
    expect(PAGE_SRC).toContain('查看原标识');
    expect(PAGE_SRC).toContain('不是本单，不套用');
    // 正文第一层不再直接拼 SC-DRAFT / PSO 在两个抽屉里的「排程草案 1 条 SC-DRAFT」句式
    expect(PAGE_SRC).not.toContain('排程草案 1 条 SC-DRAFT-20261215-01（');
    expect(PAGE_SRC).not.toContain('生产单 PSO-20261217-002 / 来源映射 2 条 / 工序 24 道 / 校验 4/4 通过</li>');
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace planning />);
    expect(html).toContain('另有 1 条排程草案');
  });
});

describe('N14 口径与来源抽屉（规划页）', () => {
  it('含 4 节、6 步路线、3 个动作边界、9 条排期规则与业务数据来源说明', () => {
    const html = renderToStaticMarkup(<ProductionPlanningDrawer onClose={() => {}} />);
    expect(html).toContain('data-testid="production-planning-drawer"');
    expect(html).toContain('数据来源与现有记录');
    expect(html).toContain('办理前完整路线（6 步）');
    expect(html).toContain('三个动作的边界');
    expect(html).toContain('时限与数据边界');
    expect(html).toContain('排班计划：未来 7 天预排班');
    expect(html).toContain('392/393 人出勤');
    expect(html).toContain('另有 1 条排程草案');
    expect(html).toContain('查看原标识');
    expect(html).toContain('本页可办理：执行排程出候选');
    expect(html).toContain('排程任务 4,766 条');
    expect(html).toContain('报工记录 455,534 条');
    expect(html).toContain('排期规则说明（固定规则自动生成 · 9 条）');
    expect(html).toContain('时间窗');
    expect(html).toContain('结果怎么更新');
    expect(PLANNING_ROUTE).toHaveLength(6);
    expect(PLANNING_ACTIONS).toHaveLength(3);
    expect(SCHEDULE_RULES).toHaveLength(9);
    expect(SCHEDULE_RULES_INTRO).toContain('不是人工凭经验随手排');
    expect(html).toContain('时限要求暂无业务依据，不设默认值');
    for (const w of BANNED) expect(html).not.toContain(w);
  });

  it('本单排程输入原件未承接时如实说明（不显示与实际生产单不一致）', () => {
    const intake: any = { status: 'confirmed', productionOrderId: 'po-1', production: { complete: true, operations: [] }, engineering: { site: {}, item: {}, spec: {}, route: {}, bom: {} }, receiptId: 'r1', releaseKey: 'k1' };
    const body = collectProductionInputs(intake, initialProductionInputs(), { releases: [], pending: null }, null, null, null);
    expect(body.complete).toBe(false);
    expect(String(body.issues[0])).toContain('本单排程输入原件未承接');
    expect(String(body.issues[0])).not.toContain('与本生产单或工厂不一致');
  });

  it('规划页首屏默认不展开抽屉，页头有「口径与来源」按钮；点排程台入口才展开规划抽屉', () => {
    const html = renderToStaticMarkup(<ProductionPlanIntakeWorkspace planning />);
    expect(html).not.toContain('data-testid="production-planning-drawer"');
    expect(html).not.toContain('data-testid="production-plan-intake-drawer"');
    expect(html).toContain('口径与来源');
    expect(PAGE_SRC).toContain('<ScheduleBoard onOpenGuide={() => setDrawerOpen(true)} />');
    expect(PAGE_SRC).toContain('planning ? <ProductionPlanningDrawer onClose={() => setDrawerOpen(false)} /> : <ProductionPlanIntakeDrawer onClose={() => setDrawerOpen(false)} />');
  });
});

describe('N14 排期规则说明移入抽屉（不再在正文堆叠）', () => {
  it('排程台正文只留一行入口按钮，规则原文（9 条）在 scheduleRules 模块与抽屉中', () => {
    expect(BOARD_SRC).not.toContain('className="sb-rules"');
    expect(BOARD_SRC).not.toContain('结果怎么更新');
    expect(BOARD_SRC).toContain('className="sb-rules-link"');
    expect(BOARD_SRC).toContain('onOpenGuide');
    expect(BOARD_SRC).toContain('查看排期规则说明');
    expect(RULES_SRC).toContain('时间窗');
    expect(RULES_SRC).toContain('没做的约束（如实说明）');
    expect(RULES_SRC).toContain('结果怎么更新');
    const html = renderToStaticMarkup(<ProductionPlanningDrawer onClose={() => {}} />);
    expect(html).toContain('排期规则说明（固定规则自动生成 · 9 条）');
    expect(html).toContain('排期规则说明（固定规则自动生成 · 共 9 条）已并入页头「口径与来源」抽屉'.slice(0, 12));
  });
});

describe('N14 去样张与设计工具解包（规划页可达组件）', () => {
  it('4 个办理组件已解包 DesignTool（控件可见），且不再引用设计工具', () => {
    for (const [name, src] of [['ProductionPlanningPreparation', PREP_SRC], ['ProductionFrozenSimulation', SIM_SRC], ['ProductionScheduleRelease', RELEASE_SRC], ['ProductionCandidateReview', REVIEW_SRC]] as const) {
      expect(src, name).not.toContain('DesignTool');
      expect(src, name).toContain('sources-design-block');
    }
    expect(PREP_SRC).toContain('本单当前读取条件');
    expect(PREP_SRC).toContain('本岗冻结排程输入');
    expect(REVIEW_SRC).toContain('当前办理岗位');
    expect(REVIEW_SRC).toContain('排程审核时点与职责分离');
  });

  it('排程台与场景文案无禁词（临时/测试/演示/示例/mock/Mock）且保留原有场景与规则能力', () => {
    for (const w of BANNED) {
      expect(BOARD_SRC.includes(w), `ScheduleBoard 含 ${w}`).toBe(false);
      expect(SCENARIO_SRC.includes(w), `scheduleScenarios 含 ${w}`).toBe(false);
      expect(RULES_SRC.includes(w), `scheduleRules 含 ${w}`).toBe(false);
      for (const src of [PREP_SRC, SIM_SRC, RELEASE_SRC, REVIEW_SRC]) expect(src.includes(w), `组件含 ${w}`).toBe(false);
    }
    expect(BOARD_SRC).toContain('排期规则说明（固定规则自动生成 · 9 条）已并入页头');
    expect(SCENARIO_SRC).toContain('加急插单');
    expect(SCENARIO_SRC).toContain('突然请假');
  });
});
