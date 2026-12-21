// @ts-nocheck — 视觉稿移植（八十五节）；N13（PLN-02 生产单排程接收）原地重构：节点条 / 口径与来源抽屉 / 去样张 / 紧凑基线；N14（PLN-02 冻结仿真与排程 #/page/planning）补规划页节点条 / 口径与来源抽屉 / 解包设计工具 / 排期规则入抽屉
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import React, { useEffect, useState } from 'react';
import { useWorkspaceState } from '../customerDemand/WorkspaceSession';
import { useProductionSourceIntake } from './useProductionSourceIntake';
import { useScheduleBoardData } from '../planningScheduling/useScheduleBoardData';
import { readProductionPlanIntake } from './productionPlanIntake';
import ProductionPlanningPreparation from './ProductionPlanningPreparation';
import ScheduleBoard from '../planningScheduling/ScheduleBoard';
import './productionSources.css';
import './productionPlanIntake.css';
import OriginalFacts from '../../../components/visualShared/OriginalFacts';
import { statusLabel } from '../../../lib/statusLabel';
import { SCHEDULE_RULES, SCHEDULE_RULES_INTRO } from '../planningScheduling/scheduleRules';

const messages = {
  'pending-load': ['正在读取服务端生产来源发布结果', '页面从服务端读取已确认的生产来源发布结果；读取完成前不展示“已发布”或“无已发布来源”。'],
  missing: ['本批还没有已发布的生产来源', '请从生产来源工作区核实已确认的发布结果；现有生产单全部是 draft，没有可接收的已发布来源。本页不会自行生成生产单。'],
  restricted: ['当前不能读取生产来源', '请联系权限责任岗恢复本次读取范围；原生产单和发布记录继续保留。'],
  pending: ['生产来源发布结果仍未知', '请返回生产来源，按原尝试查询确定回执；不能把未知结果排成待生产任务。'],
  unreleased: ['尚无已确认发布的生产单', '已保存来源草稿不代表已发布。先核本稿独立批准和原发布回执。'],
  incomplete: ['原发布结果与来源明细尚未核齐', '原回执、生产单或逐行来源未能准确对应。请交计划责任岗核清原件，不用其他工单补齐。'],
};
const unitName = unit => unit === 'PLN01-UOM-PIECE' ? '支' : unit === 'PLN01-UOM-KG' ? '千克' : '原单位记录';
const atText = v => { const t = Date.parse(v); return Number.isFinite(t) ? new Date(t).toLocaleString('zh-CN', { hour12: false }) : (v || '未取得'); };

// ── N13 · PLN-02 生产单排程接收：顶部节点条 / 口径与来源抽屉（B08 共享件，2026-12-17）──
export const PRODUCTION_PLAN_INTAKE_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: 'PLN-01 发布来源', hint: '需求齐套与生产来源：已发布生产来源 2 份（PSD-20261217-01、PSD-20261217-02）', state: 'done', route: '/page/production-sources' },
  { no: 2, label: 'PLN-02 接收', hint: '本页：按原发布回执核对生产单、来源分量与本单工序', state: 'current' },
  { no: 3, label: '排程草案', hint: '后置 PLN-02 冻结仿真与排程：排程草案 1 条（SC-DRAFT-20261215-01 已派工，3 张派工单 / 4,802 条派工项）', state: 'todo', route: '/page/planning' },
];
export const PRODUCTION_PLAN_INTAKE_STEPPER_GOAL = 'PLN-01 发布来源 → PLN-02 接收 → 排程草案';
// P31：接收页 3 节点子链路（PLN-01 发布来源 / PLN-02 接收 / 排程草案）全为相邻段换名，整条不画；导出常量保留供引用。
export const INTAKE_BOUNDARY = '本页只做生产单排程接收：按已发布回执核对这张生产单、来源分量与 24 道工序；排程依据不齐的逐项补齐，不套用别的单。正式安排在排程台办理。';
export const PRODUCTION_PLAN_INTAKE_STEPPER_HINT = '本页只办 PLN-02 接收：生产单 PSO-20261217-002 已确认（来源映射 2 条 · 工序 24 道）；排程台当前排班 442 块 / 97 员工 / 9 班组 / 54 单；排程草案 1 条已派工（日期 2026-11-27 至 11-29），与本次接收不是同一张单，不互相套用。';

/** 办理前完整路线（6 步，只读说明）。 */
export const PLAN_INTAKE_ROUTE: Array<[string, string]> = [
  ['沿原发布回执核对', '读服务端 production-source/intake：状态、生产单号、回执号、来源行数与工序数；校验发布回执一致、逐行来源映射、工序由原路线生成、正式来源底表有该单来源行。'],
  ['核对来源分量', '逐行看客户订单 / 备库的来源行、原数量与订单分配；不按来源数量补成重量，独立计划支数与重量未随本次交接提供。'],
  ['核对本单工序', '看发布时生成的工序顺序、计划数量与前序工序；查看工序不表示已经排程或开工，不在接收页补造工序。'],
  ['读取并冻结排程输入', '在「本单排程输入准备」读取本单当前设备、人手与材料依据；冻结只固定本次输入，仿真、独立批准与正式释放另办（PLN-02 冻结仿真与排程）。'],
  ['生成排程草案', '冻结后按候选仿真与独立评审生成排程草案（草稿 → 评审中 → 已批准 → 已派工）；发布后锁定，不可退回或删除。'],
  ['派工分解与资源材料承诺', '排程草案派工后生成派工单与派工项，由 PLN-03 派工分解与资源材料承诺承接。'],
];

/** 三个动作的边界（本页可做的与不能做的）。 */
export const PLAN_INTAKE_ACTIONS: Array<{ name: string; summary: string }> = [
  { name: '核对接收（只读）', summary: '核对已发布来源与排程台实际数据；不修改数据、不创建生产单或工序，缺源时写清为什么 0 与去哪建。' },
  { name: '冻结排程输入（PLN-02 后续）', summary: '只固定本次读取到的资源、材料与资格；冻结不改历史，不表示已排程或已开工（在「冻结仿真与排程」办理）。' },
  { name: '排程草案发布与派工（PLN-02 / PLN-03）', summary: '排程草案批准并派工后生成派工单与派工项；发布后锁定，不可退回或删除，审批人以系统登录人为准。' },
];

// ── N14 · PLN-02 冻结仿真与排程（#/page/planning）：节点条 / 口径与来源抽屉（B08 共享件，2026-12-17）──
export const PLANNING_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: 'PLN-01 发布来源', hint: '已发布生产来源 2 份（PSD-20261217-01、PSD-20261217-02）', state: 'done', route: '/page/production-sources' },
  { no: 2, label: 'PLN-02 接收', hint: '已确认：生产单 PSO-20261217-002 · 来源映射 2 条 · 工序 24 道', state: 'done', route: '/page/production-plan-intake' },
  { no: 3, label: '核对冻结与仿真排程', hint: '本页：未来 7 天排班计划 392/393 人 · 292 张订单 · 541,208 件（2026-11-27 起）；本单开工准备与候选仿真；排程草案 1 条 SC-DRAFT-20261215-01 已派工（3 张派工单 / 4,802 条派工项）', state: 'current' },
  { no: 4, label: 'PLN-03 派工分解', hint: '后置：已批准草案发布后同时生成派工单 / 派工项 / 资源预约；派工分解与资源材料承诺另行办理', state: 'todo', route: '/page/dispatch-commitments' },
];
export const PLANNING_STEPPER_GOAL = 'PLN-01 发布来源 → PLN-02 接收 → 核对冻结与仿真排程 → PLN-03 派工分解';
// P29：planning 分支的 4 节点子链路（PLN-01 发布来源 / PLN-02 接收 / 核对冻结仿真 / PLN-03 派工分解）全为换名跨页节点，整条不画；导出常量保留供引用。
export const PLANNING_BOUNDARY = '本页只做冻结仿真与排程：核冻结依据与资源约束、比较排程候选；正式安排、派工接受、现场发生分别在其他页办理。排程台默认看未来排期，历史报工仅供参考。';
export const PLANNING_STEPPER_HINT = '本页只办 PLN-02 冻结仿真与排程：排程台未来 7 天排班计划（2026-11-27 起 392/393 人 · 292 张订单 · 541,208 件）与历史报工参考（2026-11-26：442 块 / 97 员工 / 9 班组 / 54 单）；本单与开工准备沿原发布回执核对（已确认 · PSO-20261217-002 · 24 道工序）；排程草案 1 条 SC-DRAFT-20261215-01 已派工，草案日期 2026-11-27 至 11-29，与本次生产单不互相套用。';

/** 办理前完整路线（6 步，只读说明）。 */
export const PLANNING_ROUTE: Array<[string, string]> = [
  ['核对来源接收与排程台', '核对已确认的生产来源接收结果与本页排程台：排程台默认看未来 7 天预排班，历史报工仅参考。'],
  ['核对本单与工序', '核对当前已确认的生产单、2 条来源行与 24 道工序（顺序 / 计划数量 / 前序工序）；查看工序不表示已经排程或开工。'],
  ['开工准备六项齐备', '依次核设备与资源、人手与资格、材料预算、工程版本引用、来源有效窗、本岗权限；缺项或变化须重读，不能按旧读取冻结。'],
  ['冻结本单排程输入', '只固定本次读取到的资源、材料与资格；冻结不生成安排、不预留、不领料、不开工，后续仿真、独立批准与正式释放另办。'],
  ['候选仿真与独立审核', '按所选固定输入用有限顺序算法算预测时段（能耗未提供不参与目标）；AI 只出候选，须独立排程主管审核通过（同一员工不得自审）。'],
  ['排程草案发布与派工', '草案按草稿 → 评审中 → 已批准 → 已派工流转；批准并派工后同时生成派工单 / 派工项 / 资源预约，发布后锁定，不可退回或删除。'],
];

/** 三个动作的边界（本页可做的与不能做的）。 */
export const PLANNING_ACTIONS: Array<{ name: string; summary: string }> = [
  { name: '排程台查看与 AI 排程', summary: '查看实际排班计划与历史报工；AI 排程只出候选与建议；采纳只写入排程草案，不派工、不改正式工单。' },
  { name: '冻结输入与候选仿真', summary: '只固定本单依据并按固定参数算预测时段；不预留、不领料、不扣库存、不开工；当前冻结记录与候选仿真在本页本次办理（暂不保存到系统）。' },
  { name: '草案状态流转与发布', summary: '提交评审 / 独立通过 / 发布均按实际办理流程进行；发布并派工后锁定，操作人以系统登录人为准。' },
];

/** 右侧「口径与来源」抽屉（规划页 #/page/planning）：真实端点与真表、6 步路线、三个动作边界、时限与数据边界 + 排期规则说明。 */
export function ProductionPlanningDrawer({ onClose }: { onClose: () => void }) {
  return <aside className="sources-drawer planning-drawer" data-testid="production-planning-drawer" role="dialog" aria-label="口径与来源">
    <header><strong>口径与来源</strong><button type="button" className="button" onClick={onClose}>关闭</button></header>
    <section>
      <h3>数据来源与现有记录</h3>
      <ul className="sources-drawer-list">
        <li>排班计划：未来 7 天预排班（默认明天 2026-11-27）；当前 392/393 人出勤、3135.9/3144 小时、292 张订单、541,208 件、全勤必排 61/62 人</li>
        <li>历史报工参考（2026-11-26）：442 块 / 97 员工 / 9 班组 / 54 单 / 394 条带时间</li>
        <li>另有 1 条排程草案（已派工，排期 2026-11-27 至 11-29，3 张派工单 / 4,802 条派工项），日期不同，不是本单，不套用 <details className="sources-original-tech"><summary>查看原标识</summary><p>原草案号 SC-DRAFT-20261215-01</p></details></li>
        <li>本单接收结果：已确认；已确认 24 道工序 / 来源映射 2 条 / 校验 4/4 通过（本单与开工准备据此核对）<details className="sources-original-tech"><summary>查看原标识</summary><p>原生产单号 PSO-20261217-002</p></details></li>
        <li>班组人员池与未报工名单</li>
        <li>本页可办理：执行排程出候选、采纳写入排程草案、提交评审 / 通过 / 退回 / 发布</li>
        <li>现有业务记录：报工记录 455,534 条、生产单 39,037 张、工艺路线版本 1,460 版、排程任务 4,766 条、派工单 3 张、派工项 4,802 条、排程草案 1 条、生产来源 4 条</li>
      </ul>
    </section>
    <section>
      <h3>办理前完整路线（6 步）</h3>
      <ol className="sources-drawer-route">{PLANNING_ROUTE.map(([name, text], i) => <li key={name}><strong>{i + 1} · {name}</strong><p>{text}</p></li>)}</ol>
    </section>
    <section>
      <h3>三个动作的边界</h3>
      <dl className="sources-drawer-hints">{PLANNING_ACTIONS.map(a => <div key={a.name}><dt>{a.name}</dt><dd>{a.summary}</dd></div>)}</dl>
    </section>
    <section>
      <h3>时限与数据边界</h3>
      <p>时限要求暂无业务依据，不设默认值；冻结 / 仿真 / 审核 / 发布的岗位与时限、AI 排程建议是否必须人工审核后才可采纳，待业务确定。</p>
      <p>排程日期规则：基准日取最近有报工记录的日期（当前 2026-11-26），不等同业务日；默认看明天起 7 天预排班，历史报工仅参考不是排期。另有 1 条排程草案（排期 2026-11-27 至 11-29），与本单不是同一张单，不互相套用 <details className="sources-original-tech"><summary>查看原标识</summary><p>原草案号 SC-DRAFT-20261215-01；原生产单号 PSO-20261217-002</p></details>。</p>
      <p>冻结记录与候选仿真目前只在本页本次办理，暂不保存；排程草案与状态流转为正式业务数据。未启用的约束（前道完工后才排后道、考勤请假）如实标注，不编默认值。</p>
      <h4>排期规则说明（固定规则自动生成 · {SCHEDULE_RULES.length} 条）</h4>
      <p>{SCHEDULE_RULES_INTRO}</p>
      <ol className="planning-drawer-rules">{SCHEDULE_RULES.map(r => <li key={r.title}><strong>{r.title}</strong>：{r.text}</li>)}</ol>
    </section>
  </aside>;
}

/** 右侧「口径与来源」抽屉：真实端点与真表、6 步完整路线、三个动作边界、时限与数据边界。 */
export function ProductionPlanIntakeDrawer({ onClose }: { onClose: () => void }) {
  return <aside className="sources-drawer" data-testid="production-plan-intake-drawer" role="dialog" aria-label="口径与来源">
    <header><strong>口径与来源</strong><button type="button" className="button" onClick={onClose}>关闭</button></header>
    <section>
      <h3>数据来源与现有记录</h3>
      <ul className="sources-drawer-list">
        <li>本单接收结果：已确认；已取得发布回执 / 来源映射 2 条 / 工序 24 道 / 校验 4/4 通过 <details className="sources-original-tech"><summary>查看原标识</summary><p>原生产单号 PSO-20261217-002；原已发布生产来源 PSD-20261217-01、PSD-20261217-02</p></details></li>
        <li>排程台背景数字（仅供参考，不是本单）：当前排班 442 块 / 97 员工 / 9 班组 / 54 单；排程草案 1 条（已派工，排期 2026-11-27 至 11-29，3 张派工单 / 4,802 条派工项），排期与本次接收不是同一张单，不互相套用 <details className="sources-original-tech"><summary>查看原标识</summary><p>原草案号 SC-DRAFT-20261215-01</p></details></li>
        <li>现有业务记录：生产单 39,037 张（已发布 2 张）、生产来源 4 条、来源发布记录 2 条、来源草稿 2 条、排程任务 4,766 条、派工单 3 张、派工项 4,802 条、排程草案 1 条、报工记录 455,534 条</li>
        <li>本页只查看、不修改数据：生产单与工序由「需求齐套与生产来源」独立批准并整单发布时生成；本页不造单、不补工序、不创建排程草案。</li>
      </ul>
    </section>
    <section>
      <h3>办理前完整路线（6 步）</h3>
      <ol className="sources-drawer-route">{PLAN_INTAKE_ROUTE.map(([name, text], i) => <li key={name}><strong>{i + 1} · {name}</strong><p>{text}</p></li>)}</ol>
    </section>
    <section>
      <h3>三个动作的边界</h3>
      <dl className="sources-drawer-hints">{PLAN_INTAKE_ACTIONS.map(a => <div key={a.name}><dt>{a.name}</dt><dd>{a.summary}</dd></div>)}</dl>
    </section>
    <section>
      <h3>时限与数据边界</h3>
      <p>时限要求暂无业务依据，不设默认值；生产单接收后是否必须人工确认接收、审批岗位与时限待业务确定。</p>
      <p>排程日期规则：历史报工参考日期 2026-11-26 是最近有报工记录的日期，不等同业务日；另有 1 条排程草案（2026-12-15 采纳），与本次接收不是同一张单，不互相套用。</p>
      <p>单位按原记录展示（不猜支 / 千克）；来源缺失或工序未核齐时如实显示空态与数量，不补成 0 冒充有数据。</p>
    </section>
  </aside>;
}

export function ServerSourceNote({ intakeView }) {
  if (intakeView.loading) {
    return <p className="inline-note intake-server-source" data-testid="intake-server-source" role="status">正在核对生产来源发布结果…</p>;
  }
  const checks = intakeView.validation?.checks || [];
  const passed = checks.filter((c) => c.passed).length;
  const statusText = intakeView.degraded ? '暂时无法核对'
    : intakeView.status === 'confirmed' ? '已确认'
      : intakeView.status === 'unreleased' ? '未发布'
        : '无已发布来源';
  return <p className="inline-note intake-server-source" data-testid="intake-server-source" role="status">
    {intakeView.degraded ? '读取失败：' : '数据核对：'}<strong>{statusText}</strong>
    {!intakeView.degraded && checks.length ? ` · 校验 ${passed}/${checks.length} 通过（${checks.map((c) => `${c.label}${c.passed ? '✓' : '✗'}`).join('；')}）` : ''}
    {intakeView.release ? ` · 生产单 ${intakeView.release.productionOrderNo || ''} · 来源映射 ${intakeView.sourceMappings} 条 · 工序 ${intakeView.operations} 道` : ''}
    {intakeView.note ? <><br/>{intakeView.note}</> : null}
  </p>;
}

/** 下一节点「排程草案」现状：只读 GET page/schedule-drafts，不创建、不改状态、不派工。 */
function useScheduleDrafts() {
  const [s, setS] = useState({ loading: true, error: '', items: [], total: 0, note: '' });
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/schedule-drafts', { headers: { Accept: 'application/json' } })
      .then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
      .then((d: any) => { if (alive) setS({ loading: false, error: '', items: Array.isArray(d?.items) ? d.items : [], total: Number(d?.total ?? 0), note: String(d?.note ?? '') }); })
      .catch((e: any) => { if (alive) setS({ loading: false, error: String(e?.message || e), items: [], total: 0, note: '' }); });
    return () => { alive = false; };
  }, []);
  return s;
}

const draftStatusText = s => s === 'dispatched' ? '已派工' : s === 'approved' ? '已批准' : s === 'reviewing' ? '评审中' : s === 'draft' ? '草稿' : (s || '未取得');

export function NextScheduleDrafts() {
  const drafts = useScheduleDrafts();
  const eventsOf = d => Array.isArray(d?.events) ? d.events : [];
  const lastOf = d => eventsOf(d)[eventsOf(d).length - 1];
  const dispatchedOf = d => [...eventsOf(d)].reverse().find(e => e.type === 'dispatched');
  return <section className="surface intake-drafts" aria-label="排程草案下一节点现状">
    <div className="sources-section-heading"><h2>排程草案（下一节点）</h2><span className="sources-state">{drafts.loading ? '正在读取' : drafts.error ? '获取失败' : `当前 ${drafts.total} 条`}</span></div>
    {drafts.error ? <p role="status">获取排程草案失败（{drafts.error}）；本页不展示旧记录或估算值。</p>
      : drafts.loading ? <p role="status">正在读取排程草案…</p>
      : drafts.items.length ? <div className="intake-draft-list" role="table" aria-label="排程草案列表">
          <div className="intake-draft-row is-head" role="row"><span role="columnheader">草案号</span><span role="columnheader">状态</span><span role="columnheader">排期日</span><span role="columnheader">派工单</span><span role="columnheader">最近事件</span></div>
          {drafts.items.map(d => { const last = lastOf(d), dis = dispatchedOf(d), orders = Array.isArray(dis?.dispatchOrders) ? dis.dispatchOrders : []; return <div className="intake-draft-row" role="row" key={d.id}>
            <span role="cell" data-k="草案号">{d.id}</span>
            <span role="cell" data-k="状态"><span className="intake-draft-state">{draftStatusText(d.status)}</span></span>
            <span role="cell" data-k="排期日">{Array.isArray(d.planDates) && d.planDates.length ? d.planDates.join('、') : '未取得'}</span>
            <span role="cell" data-k="派工单">{orders.length ? `${orders.map(o => o.dispatchNo || '未取得').join('、')}（${orders.length} 张 / ${orders.reduce((n, o) => n + Number(o.itemCount || 0), 0).toLocaleString('zh-CN')} 条派工项）` : '尚未派工'}</span>
            <span role="cell" data-k="最近事件">{last ? `${statusLabel(last.type) || '未取得'} · ${last.by || '未取得'} · ${atText(last.at)}` : '无事件记录'}</span>
          </div>; })}
        </div>
        : <p>当前暂无排程草案：排程输入冻结并完成候选评审后才生成草案。</p>}
    <p className="inline-note">排程草案是「冻结仿真与排程」的办理结果；本页仅供查看，不创建、不改状态、不派工。{drafts.note ? ` 说明：${drafts.note}` : ''}</p>
  </section>;
}

export default function ProductionPlanIntakeWorkspace({ planning = false }) {
  // B06：主真相 = 服务端读取端点（pln01-production-sources-v1 等价结构）；本地会话快照仅在断网时降级展示
  const productionSource = useProductionSourceIntake();
  const [selectedRowKey, setSelectedRowKey] = useState(null);
  const [selectedOperationId, setSelectedOperationId] = useState(null);
  // 页签只在 #planning（planning=true）启用；另一个入口 #production-plan-intake 保持原顺序平铺。
  const [tab, setTab] = useWorkspaceState('planning.tab.v1', 'board');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const read = productionSource.loading ? { status: 'pending-load' } : readProductionPlanIntake(productionSource.source);
  const showOrder = !planning || tab === 'order';
  const showPrepare = !planning || tab === 'prepare';
  // 2026-12-16：'排程任务明细' 与 '本批还没有已发布的生产来源' 属生产单交接（本单与工序/开工准备），排程台 tab 下不渲染
  const showIntake = !planning || tab !== 'board';
  // 摘要用排程台同一份数据算，避免页签上的数字和里面不一致。
  // 数据来自真端点（labor_entry 工时 + team 班组），不再读静态数组。
  const { lines: scheduleLines, loading: boardLoading } = useScheduleBoardData();
  // P29：页签只留简洁名词与短语，数量/规则脚注下沉到对应区块内说明行。
  const boardMeta = boardLoading ? '读取中…' : '未来排期 · 历史参考';
  return <main className={`sources-workspace intake-workspace sources-compact${planning ? ' planning-mode' : ''}`}>
    {planning ? <p className="sources-boundary" data-testid="planning-boundary">{PLANNING_BOUNDARY}</p> : <p className="sources-boundary" data-testid="intake-boundary">{INTAKE_BOUNDARY}</p>}
    <header className="sources-heading">
      <div>
        <p className="sources-eyebrow">{planning ? '计划排程岗 · 冻结仿真与排程' : '计划排程岗 · 生产单交接'}</p>
        <h1>{planning ? '生产单排程' : '生产单排程接收'}</h1>
        <p className="ui-hint">{planning ? '排程台看未来 7 天预排班（历史报工仅参考）；本单与工序沿原发布回执；开工准备核六项依据、冻结输入后看候选仿真与排程草案。另有 1 条排程草案，日期不同，不是本单，不套用。' : '沿本批原发布回执核对生产单、来源分量和排程未齐条件。'}</p>
      </div>
      <div className="sources-head-actions">
        <p className="sources-scope-note" role="note">{planning ? '排程台与排程草案显示系统实际数据；AI 排程仅出候选，须独立审核通过后才可发布；本页不直接派工、不改正式工单。' : '本页查看已发布的生产来源：生产单与工序由 PLN-01 独立批准并整单发布时生成，本页不造单、不补工序、不修改数据。'}</p>
        <button type="button" className="button sources-drawer-btn" onClick={() => setDrawerOpen(true)}>口径与来源</button>
      </div>
    </header>
    <p className="sources-intake-self" data-testid="intake-self-layer" role="status">{read.status === 'confirmed' ? `当前接收：生产单已确认，来源 ${read.rows.length} 条、工序 ${read.production?.operations?.length ?? 0} 道，逐项核对中` : productionSource.loading ? '当前接收：正在核对本批生产来源发布结果' : productionSource.degraded ? '当前接收：暂时读不到发布结果，接收尚未确认' : '当前接收：生产单尚未确认'}；与排程草案不是同一张单，不互相套用（排程台与草案背景数字见「口径与来源」抽屉）。</p>
    <ServerSourceNote intakeView={productionSource}/>
    {planning && <nav className="compact-tabs planning-tabs" role="tablist" aria-label="排程三问">{[
      { id: 'board', name: '排程台', meta: boardMeta },
      { id: 'order', name: '本单与工序', meta: read.status === 'confirmed' ? '已确认' : '来源未齐' },
      { id: 'prepare', name: '开工准备', meta: '冻结 · 最近结果' },
    ].map((t, i) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="planning-tab"
      onClick={() => { setTab(t.id); document.querySelector('.planning-tabs')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }}>
      <strong>{i + 1}. {t.name}</strong><small>{t.meta}</small>
    </button>)}</nav>}
    {planning && tab === 'board' && <ScheduleBoard onOpenGuide={() => setDrawerOpen(true)} />}
    {planning && <p className="sources-tab-footnote" data-testid="planning-tab-footnote">排程台默认展示未来 7 天排期（每日按固定规则生成），历史报工 {scheduleLines.length} 个班组仅作参考；本单已确认工序 {read.status === 'confirmed' ? `${read.production?.operations?.length ?? 0} 道` : '未确认'}；开工准备用于冻结输入与查看最近结果。</p>}
    {showIntake && read.status === 'missing' && <section className="surface intake-order intake-empty" aria-label="排程任务明细">
      <div className="sources-section-heading"><h2>{planning ? '排程任务明细' : '可接收的生产单与工序'}</h2><span className="sources-state">尚未发布</span></div>
      <dl className="facts sources-facts intake-empty-facts">
        <div><dt>为什么是 0</dt><dd>当前还没有已确认并整单发布的生产来源；生产单与工序只在 PLN-01 独立批准并整单发布时生成，本页不造单、不补工序。</dd></div>
        <div><dt>去哪建</dt><dd>到「需求齐套与生产来源」按原需求逐行编制来源、独立批准后整单发布；发布回执落库后回到本页按原回执接收。</dd></div>
        <div><dt>可列维度</dt><dd>工序 / 计划数量 / 计划时间 / 计划资源：暂无可列行，缺源时不预填、不套用其他工单。</dd></div>
      </dl>
      <div className="sources-actions"><a className="button primary" href="#/page/production-sources">去需求齐套与生产来源</a></div>
    </section>}
    {showIntake && (read.status !== 'confirmed' ? <section className="surface" role="status"><h2>{messages[read.status][0]}</h2><p>{messages[read.status][1]}</p><a className="button" href="#/page/production-sources">返回生产来源</a></section> : <>
      {showOrder && <>
      <section className="surface intake-order"><div className="sources-section-heading"><h2>已发布来源的生产单</h2><span className="sources-state">沿原生产来源回执接收</span></div><dl className="facts sources-facts"><div><dt>生产单号</dt><dd>{productionSource.release?.productionOrderNo ?? read.productionOrderId}</dd></div><div><dt>原发布回执</dt><dd>已取得（随原发布登记）</dd></div><div><dt>原发布时刻</dt><dd>{atText(read.releasedAt)}</dd></div><div><dt>原来源行数</dt><dd>{read.rows.length} 行</dd></div></dl>
      <h3>本单原来源分量</h3><p className="intake-row-hint">选择来源行，查看本行数量与用途</p><div className="intake-source-list" aria-label="生产单来源行">{read.rows.map((row,rowIndex)=><button type="button" key={row.key} aria-pressed={(selectedRowKey||read.rows[0]?.key)===row.key} onClick={()=>setSelectedRowKey(row.key)}><span><strong>{row.kind==='sales_order'?'客户订单':'备库'}</strong><small>来源行 第 {rowIndex+1} 行</small></span><b>{row.quantity.value} {unitName(row.quantity.uomId)}</b></button>)}</div>{(()=>{const row=read.rows.find(x=>x.key===selectedRowKey)||read.rows[0];return row&&<section className="intake-row-detail" aria-label="所选来源行详情"><h4>{row.kind==='sales_order'?'客户订单来源':'备库来源'}</h4><dl><div><dt>来源行</dt><dd>第 {read.rows.findIndex(x=>x.key===row.key)+1} 行</dd></div><div><dt>原数量</dt><dd>{row.quantity.value} {unitName(row.quantity.uomId)}</dd></div><div><dt>{row.kind==='sales_order'?'订单行':'备库目的'}</dt><dd>{row.kind==='sales_order'?'已随原发布对应订单行':row.stockReason}</dd></div><div><dt>订单分配</dt><dd>{row.kind==='sales_order'?'已分配':'无订单分配'}</dd></div></dl></section>;})()}
      <p className="inline-note">本单各来源行保留原分量。独立计划支数和重量未随本次交接提供，不按来源数量补成重量，也不套用其他工单的排程。</p>
      <details className="sources-original"><summary>核对原来源与发布时工程引用</summary><dl className="facts sources-facts">{Object.entries({工厂:read.engineering.site,产品:read.engineering.item,规格:read.engineering.spec,路线:read.engineering.route,物料清单:read.engineering.bom}).map(([label,ref])=><div key={label}><dt>{label}</dt><dd>{ref?.id??'未取得'} · 原版本 {ref?.expectedVersion??'未知'}</dd></div>)}</dl><pre>{JSON.stringify({sourceDraftId:read.sourceDraftId,draftRevisionId:read.draftRevisionId,sourceSnapshotDigest:read.sourceSnapshotDigest,releaseKey:read.releaseKey,rows:read.rows},null,2)}</pre></details></section>
      {read.production.complete?<section className="surface intake-order intake-operations"><div className="sources-section-heading"><h2>本单已生成工序</h2><span className="sources-state">原发布时生成{read.production.operations.length}道</span></div><div className="sources-table-scroll"><table><thead><tr><th>顺序</th><th>生产工序</th><th>计划数量</th><th>前序工序</th></tr></thead><tbody>{read.production.operations.map((op,i)=><tr key={op.id}><td>第{i+1}道</td><td><button type="button" className="intake-operation-button" aria-pressed={(selectedOperationId||read.production.operations[0]?.id)===op.id} onClick={()=>setSelectedOperationId(op.id)}>{op.name}</button></td><td>{op.plannedQuantity.value} {unitName(op.plannedQuantity.uomId)}</td><td>{op.predecessorOperationIds.length?op.predecessorOperationIds.map(id=>read.production.operations.find(x=>x.id===id)?.name??'前序未核齐').join('、'):'无前序工序'}</td></tr>)}</tbody></table></div>{(()=>{const op=read.production.operations.find(x=>x.id===selectedOperationId)||read.production.operations[0];if(!op)return null;const index=read.production.operations.findIndex(x=>x.id===op.id);return <section className="intake-operation-detail" aria-label="所选生产工序详情"><div><small>生产工序 · 第{index+1}道</small><h3>{op.name}</h3></div><dl><div><dt>计划数量</dt><dd>{op.plannedQuantity.value} {unitName(op.plannedQuantity.uomId)}</dd></div><div><dt>前序工序</dt><dd>{op.predecessorOperationIds.length?op.predecessorOperationIds.map(id=>read.production.operations.find(x=>x.id===id)?.name??'前序未核齐').join('、'):'无前序工序'}</dd></div><div><dt>工序位置</dt><dd>第 {index+1} 道（按原发布顺序）</dd></div></dl><p>查看工序不表示已经排程或开工。</p></section>;})()}<p className="inline-note">以上为这张生产单发布时生成的工序；订单与备库来源行另列，不代表工序数量。原发布回执不包含后续排程安排、资源预约或实际开工；本单排程办理结果见下方。</p><details className="sources-original"><summary>核对本单工序编号与原路线</summary><OriginalFacts value={read.production}/><pre>{JSON.stringify(read.production,null,2)}</pre></details></section>:<section className="surface" role="status"><h2>完整工序尚未核齐</h2><p>原发布未提供完整工序出生记录，或工序与本单原路线、数量、前后序未对应；保原发布，不在接收页补造工序。</p></section>}
      </>}
      {showPrepare&&<ProductionPlanningPreparation intake={read} productionSource={productionSource.source}/>}
    </>)}
    {showIntake && <NextScheduleDrafts />}
    {drawerOpen ? (planning ? <ProductionPlanningDrawer onClose={() => setDrawerOpen(false)} /> : <ProductionPlanIntakeDrawer onClose={() => setDrawerOpen(false)} />) : null}
  </main>;
}
