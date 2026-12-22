import React, { useEffect, useMemo, useState } from 'react';
import { WorkbenchGuideCards } from './WorkbenchGuide';
import { readLogin, writeLogin, staff, loadRoster, subscribeRoster, type LoginState } from '../../../lib/loginSession.js';
import { liveClient } from '../../../lib/liveClient.js';
import { roleProfiles } from './roleProfiles.js';
import roleViews from './roleViews.json';
import { AiRoleReview } from '../../../components/chainNav/AiReviewLink.js';
import { groupOfRole } from '../../../components/chainNav/roleChatGroup.js';
import './roleTaskHome.css';

/**
 * RoleHome —— 岗位工作台「我的工作」（2026-12-06 视觉稿对齐七十五节：完整结构复刻）。
 *
 * 按视觉稿 4178/#workbench 的区块顺序逐块对齐（DOM 大纲实测）：
 *   ① heading：kicker（岗位工作台）+ h1（我的工作）+ goal + boundary + 岗位视图 select（25 岗）
 *   ② 身份卡：tone 徽章 + KBV/工厂 + 岗位名 + goal/boundary + 指标卡（可点筛选）
 *   ③ 生产任务与现场报工（surface）：岗位动线四入口（按 pages 前 4 项）
 *   ④ modes 三 tab：工作台 / 待办事项 / 专业工作区（aria-pressed）
 *   ⑤ 待办任务（surface）：队列摘要 + 待办表（办理任务/数量/当前状态/下一岗/操作）
 *   ⑥ 本岗工作区（surface）：搜索框 + 工作区表（工作区/办理内容/操作）
 *
 * 诚实声明（2026-12-12 F10 更新）：岗位 / 部门 / 在岗人数来自真端点
 * `GET /api/tnet/page/role-workbench-summary?role=<ROLE-xx>`（`employment_assignment` × O1 岗位映射，1,039 行）；
 * 待办表**无真源**（5 张派工表 0 行、`production_order` 无责任岗字段）→ 表头保留、数据空态，`roleViews.json` 的 76 条样例已清。
 */

interface RoleTask {
  title: string;
  document: string;
  quantity?: string;
  status: string;
  nextRole: string;
  href: string;
  kind?: string;
  stage?: string;
}

interface RoleEntry {
  id: string;
  name: string;
  viewId: string;
  goal: string;
  tasks: RoleTask[];
  preparation: string;
  boundary: string;
  pages: Array<{ name: string; href: string }>;
}

/** 端点 `page/role-workbench-summary` 返回体（F10 建，2026-12-12：真组织/岗位/在岗人数）。 */
interface MyWorkPayload {
  employee: { code: string; name: string; status: string; department: string; departmentIsLegacy: boolean } | null;
  assignments: Array<{ name: string; code: string; department: string; roleId: string; kind: string; validFrom: string | null }>;
  role: { roleId: string; positionName: string; positionCode: string; workTracked?: boolean };
  positionScope: { positions: Array<{ name: string; code: string; department: string; headcount: number }>; headcount: number; note: string };
  myWork: { windowDays: number; reports: number; workDays: number; statDays: number; minutes: number; processes: Array<{ code: string; name: string; minutes: number; rows: number; share: number }>; hasRecords: boolean; firstDay?: string | null; lastDay?: string | null };
  pending: { relevant?: boolean; supported: boolean; rows: Record<string, number>; reason: string;
    todos?: Array<{ id: string; dispatchNo: string; dispatchDate: string; orderNo: string | null; productCode: string | null; processCode: string; processName: string | null; plannedQty: number | null; status: string }>;
    base?: { pendingOrders: number; withSchedule: number; withoutSchedule: number; note: string };
    sourceCounts?: { dispatch: number; collaboration: number; approval: number };
    collaboration?: { view: string; total: number; truncated: boolean; byStatus: { pending: number; in_progress: number; blocked: number }; positions: string[]; items: MyTodoTask[]; sources: MyTodoSource[] } };
  /** B03：派生视图（我的待办=协同任务本体投影，不建待办表） */
  derivedViews?: { myTodo: MyTodoView | null };
  note?: string;
}

interface MyTodoTask {
  id: string; title: string; fromRole: string; toRole: string; status: string; note?: string;
  dueAt: string | null; sourceKind: string | null; sourceId: string | null;
  sourceTitle?: string | null; sourceHref?: string | null; claimedBy?: string | null;
}
interface MyTodoSource { key: string; label: string; count: number; href: string }
interface MyTodoView {
  view: string; asOf: string;
  employee: { id: string; code: string; name: string } | null;
  positions: string[]; items: MyTodoTask[]; total: number; limit: number; offset: number; truncated: boolean;
  byStatus: { pending: number; in_progress: number; blocked: number };
  sourceCounts: { dispatch: number; collaboration: number; approval: number };
  sources: MyTodoSource[]; note?: string;
}

interface RoleWorkbench {
  roleId: string;
  headcount: number;
  positionCount: number;
  positions: Array<{ code: string; name: string; tier: string; headcount: number; department?: string | null }>;
  departments: Array<{ name: string; headcount: number }>;
  /** 本角色族是否存在「任务派到岗位/人」的真源。实测恒 false（5 张派工表 0 行），前端据此显示 `—` 而非 `0 项`。 */
  pendingSupported: boolean;
  pendingRows: Record<string, number>;
  /** 本岗真值指标（2026-12-13）：有值时页面指标卡直接用它，不再走 role.tasks 维度。 */
  metrics?: Array<{ label: string; value: number; note: string; href?: string }>;
  note?: string;
}

const data = roleViews as { roles: RoleEntry[] };
const roles = data.roles;

/**
 * 岗位分组（视觉稿 shared/roleGroups.js 原样口径）：按主业务链路顺序给 25 岗分组，
 * 顺序：需求→报价→订单→工程→计划→生产→质量→模具→采购委外→收发货→结算→经营→支撑。
 */
const ROLE_GROUPS: Array<{ id: string; label: string; roles: RoleEntry[] }> = [
  { id: 'sales', label: '需求、报价与订单', roles: ['ROLE-01', 'ROLE-02', 'ROLE-03'] },
  { id: 'engineering', label: '产品与工程', roles: ['ROLE-04', 'ROLE-05'] },
  { id: 'planning', label: '计划与排程', roles: ['ROLE-06'] },
  { id: 'production', label: '生产执行', roles: ['ROLE-07', 'ROLE-08', 'ROLE-09'] },
  { id: 'quality', label: '质量与检验', roles: ['ROLE-10', 'ROLE-11'] },
  { id: 'tooling', label: '模具与工装', roles: ['ROLE-12'] },
  { id: 'purchase', label: '采购与委外', roles: ['ROLE-13', 'ROLE-14'] },
  { id: 'warehouse', label: '收发货与仓储', roles: ['ROLE-15', 'ROLE-16'] },
  { id: 'finance', label: '结算、资金与成本', roles: ['ROLE-17', 'ROLE-18', 'ROLE-19'] },
  { id: 'management', label: '经营管理', roles: ['ROLE-25'] },
  { id: 'support', label: '人事、设备、能源与平台', roles: ['ROLE-20', 'ROLE-21', 'ROLE-22', 'ROLE-23', 'ROLE-24', 'ROLE-26'] },
].map((g) => ({
  ...g,
  roles: g.roles.map((id) => roles.find((r) => r.id === id)).filter((r): r is RoleEntry => Boolean(r)),
}));

/** 视觉稿 hash 路由 → 业务页路由。 */
const routeOf = (href: string): string => {
  const raw = href.replace(/^#/, '');
  const map: Record<string, string> = {
    'customer-demand': '/page/demand-conversion',
    'product-specification': '/page/product-specification',
    planning: '/planning/calendar',
    procurement: '/purchase/order-review',
    warehouse: '/stock/inventory',
    production: '/production/output-summary',
    quality: '/quality/inspection-pending',
    finance: '/finance/task-route',
    tooling: '/equipment/tooling',
    equipment: '/equipment/ledger',
    people: '/page/people-journey',
    'document-review': '/documents/journey',
    'account-access': '/system/role-browse',
    configuration: '/page/configuration-governance',
    'production-sources': '/production/demand-allocation',
    quotation: '/quotation/ledger',
    workbench: '/',
  };
  return map[raw] ?? `/${raw}`;
};

/** 视觉稿「生产任务与现场报工」的四入口：计划员岗位的典型入口是 查看齐套与排程/打开生产任务路线/查看生产单跟进/查看生产记录差异。按岗位 pages 前 4 项生成。 */
const productionEntries = (role: RoleEntry): Array<{ name: string; note: string; href: string }> => [
  { name: '查看齐套与排程', note: '看本岗需求的物料齐套与排程状态', href: routeOf('production-sources') },
  { name: '打开生产任务路线', note: '按任务路线逐步办理', href: '/production/correction-journey' },
  { name: '查看生产单跟进', note: '生产单当前环节与负责人', href: '/page/work-report' },
  { name: '查看生产记录差异', note: '现场记录与排产的差异跟进', href: '/production/correction-recovery' },
];

const MODES = [
  { key: 'tasks', label: '工作台' },
  { key: 'objects', label: '待办事项' },
  { key: 'workspaces', label: '专业工作区' },
] as const;
type ModeKey = (typeof MODES)[number]['key'];

function metricValue(def: { dimension: string; match?: string }, role: RoleEntry): number {
  if (def.dimension === 'total') return role.tasks.length;
  if (def.dimension === 'kind') return role.tasks.filter((t) => t.kind === def.match).length;
  if (def.dimension === 'stage') return role.tasks.filter((t) => (t.stage ?? '').includes(def.match ?? '')).length;
  return role.tasks.length;
}

/**
 * 派工真源行数合计（5 张表全 0 时用于页面写明「为什么空」）。
 * 2026-12-13 起页面不再用它自证「库内无源」，保留给诊断与单测调用。
 */
export function pendingRowsTotal(rows: Record<string, number> | undefined): number {
  return Object.values(rows ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);
}

// P13 · 我的工作（首页）：页头入口说明；自指+跨域子链路整条不画（R8/R11/E15/E20）。
export const ROLE_HOME_ENTRY = '这里汇总本人待办与工作区入口；具体办理从业务链节点或侧栏进入。';

export interface TodoSourceLink { key: string; label: string; count: number; href: string }
export interface TodoSourceCounts { dispatch: number; collaboration: number; approval: number }

/** 待办来源计数与去来源页链接：取 my-work 派生视图，未加载时如实给 0 与来源页（不编数）。 */
export function todoSourceView(myWork: MyWorkPayload | null): { counts: TodoSourceCounts; sources: TodoSourceLink[] } {
  const counts: TodoSourceCounts = myWork?.derivedViews?.myTodo?.sourceCounts
    ?? myWork?.pending?.sourceCounts
    ?? { dispatch: 0, collaboration: 0, approval: 0 };
  const sources: TodoSourceLink[] = myWork?.derivedViews?.myTodo?.sources?.length
    ? myWork.derivedViews.myTodo.sources
    : myWork?.pending?.collaboration?.sources?.length
      ? myWork.pending.collaboration.sources
      : [
          { key: 'dispatch', label: '派工单', count: counts.dispatch, href: '#/page/dispatch-read' },
          { key: 'collaboration', label: '协同任务', count: counts.collaboration, href: '#/page/collaboration' },
          { key: 'approval', label: '待审批', count: counts.approval, href: '#/page/approval-center' },
        ];
  return { counts, sources };
}

export interface RoleHomeDrawerProps {
  roleName: string;
  roleId: string;
  goal: string;
  preparation: string;
  boundary: string;
  positionSummary: string;
  counts: TodoSourceCounts;
  sources: TodoSourceLink[];
  onClose: () => void;
}

/**
 * N01 右侧「口径与来源」抽屉：说明本人待办来源、空态原因、真实端点与边界。
 * 只读说明，不办理、不改数据。
 */
export function RoleHomeDrawer({
  roleName, roleId, goal, preparation, boundary, positionSummary, counts, sources, onClose,
}: RoleHomeDrawerProps): React.ReactElement {
  return (
    <aside className="compact-drawer role-home-drawer" aria-label="口径与来源" data-testid="role-home-drawer">
      <header>
        <strong>口径与来源</strong>
        <button type="button" className="button" onClick={onClose}>关闭</button>
      </header>
      <div className="compact-stack">
        <section>
          <h4>当前岗位</h4>
          <p>{roleName} · {roleId}</p>
          <p className="compact-muted">目标：{goal} · 准备：{preparation} · 边界：{boundary}</p>
          <p className="compact-muted">{positionSummary}</p>
        </section>
        <section>
          <h4>本人待办与来源计数</h4>
          <p data-testid="role-home-drawer-counts">
            派工 <strong>{counts.dispatch}</strong> · 协同 <strong>{counts.collaboration}</strong> · 待审批 <strong>{counts.approval}</strong>
          </p>
          <ul className="role-home-drawer-list">
            {sources.map((s) => (
              <li key={s.key}><a href={s.href}>{s.label}</a>（{s.count}）</li>
            ))}
          </ul>
          <p className="compact-muted">
            待办 = 任务本体派生视图（不另建待办表）：承接人为本人或本岗位匹配、且状态未办结的派工 / 协同 / 待审批任务；
            没有派到本人或本岗位的任务时如实显示 0，不预置样例。
          </p>
        </section>
        <section>
          <h4>真实端点</h4>
          <ul className="role-home-drawer-list">
            <li>GET /api/tnet/page/role-workbench-summary?role={roleId || 'ROLE-xx'} — 本角色族岗位、在岗人数与本岗指标</li>
            <li>GET /api/tnet/page/my-work — 本人档案、任职与待办（派工 / 协同 / 审批派生计数）</li>
            <li>GET /api/tnet/page/dispatch/candidates — 可派工订单候选（仅计划 / 车间 / 班组 / 企业管理岗）</li>
            <li>POST /api/tnet/page/dispatch/create · page/dispatch/done — 派工开单与报完工（服务端校验）</li>
          </ul>
        </section>
        <section>
          <h4>时限与数据边界</h4>
          <p className="compact-muted">
            待办时限 / 优先级无真源，不设默认值；待办状态随业务单据办结自动回落，不在本页单独关单。
            本页只读汇总，不产生业务事实。
          </p>
        </section>
      </div>
    </aside>
  );
}

export function RoleHome(): React.ReactElement {
  const [login, setLogin] = useState<LoginState>(() => readLogin());
  const [mode, setMode] = useState<ModeKey>('tasks');
  const [drawerOpen, setDrawerOpen] = useState(false);
  /** 筛选桶（视觉稿 openBucket 口径：{dimension, match, label} 三元组，不是裸字符串）。 */
  const [bucket, setBucket] = useState<{ dimension: string; match?: string; label: string } | null>(null);
  const [focusTask, setFocusTask] = useState('');
  const [query, setQuery] = useState('');
  // P11：本人任职来自名册（employee-roster.positions）。AppShell 通常会先加载，这里兜底并订阅刷新。
  const [, setRosterTick] = useState(0);
  useEffect(() => {
    let alive = true;
    const bump = () => { if (alive) setRosterTick((v) => v + 1); };
    if (!staff.length) void loadRoster().then(bump).catch(() => {});
    return subscribeRoster(bump);
  }, []);

  // P11：登录角色映射不上任何角色族时**不再兜底 ROLE-06**——否则「无角色视图」的人会看到计划员的活。
  const selfRole = useMemo(() => roles.find((r) => r.id === login.role) ?? null, [login.role]);
  /**
   * 跨岗位只读浏览（2026-12-13 15:38 用户定）：
   * **功能保留，入口默认关闭**——「仅仅去掉/不展示入口，不是把功能页面去掉」；
   * 后续要给管理人员开口子时，只改这个开关（或接权限判定），页面与水印、禁采纳逻辑都已在位。
   */
  const ALLOW_OTHER_ROLE_BROWSE = false;
  const [otherRoleId, setOtherRoleId] = useState('');
  const otherRole = ALLOW_OTHER_ROLE_BROWSE && otherRoleId
    ? (roles.find((r) => r.id === otherRoleId) ?? null)
    : null;
  const role = otherRole ?? selfRole;
  const readOnly = !!otherRole;

  /**
   * 岗位/在岗人数真值（F10）。切岗位即重取；失败保持 null（页面显示「—」，不回落样例）。
   * 这里是本页**唯一**的网络请求，改前零请求。
   */
  const [workbench, setWorkbench] = useState<RoleWorkbench | null>(null);
  const roleId = role?.id ?? '';
  useEffect(() => {
    let alive = true;
    setWorkbench(null);
    if (!roleId) return () => { alive = false; };
    liveClient
      .get<RoleWorkbench>('page/role-workbench-summary', { role: roleId })
      .then((d) => { if (alive) setWorkbench(d); })
      .catch(() => { if (alive) setWorkbench(null); });
    return () => { alive = false; };
  }, [roleId]);

  /**
   * P11：本人实时工作事实（page/my-work）。按工号（无工号退回姓名）取，只读真库。
   * 用于：① 页面「我的实际工作」 ② AI 提示词初值 ③ 待办空缺原因。
   */
  const [myWork, setMyWork] = useState<MyWorkPayload | null>(null);
  const [myWorkError, setMyWorkError] = useState('');
  const [myWorkTick, setMyWorkTick] = useState(0);
  const myWorkKey = login.employeeCode || login.person;
  useEffect(() => {
    let alive = true;
    setMyWork(null); setMyWorkError('');
    if (!myWorkKey) return () => { alive = false; };
    // 带当前选择的角色族：一人多岗时 my-work 要按「本次办理的岗」返回（否则总按主岗，计划员兼任会被当成产销专员）
    const params: Record<string, string> = login.employeeCode
      ? { employeeCode: login.employeeCode, ...(login.role ? { role: login.role } : {}) }
      : { employeeId: login.person, ...(login.role ? { role: login.role } : {}) };
    liveClient.get<MyWorkPayload>('page/my-work', params)
      .then((d) => { if (alive) setMyWork(d); })
      .catch(() => { if (alive) { setMyWork(null); setMyWorkError('本人工作事实读取失败'); } });
    return () => { alive = false; };
  }, [myWorkKey, login.employeeCode, login.person, login.role, myWorkTick]);

  /** P11：AI 提示词初值——只写已查到的真数；没数据就写「无记录」，不含任何编造单据/数量。 */
  const promptSeed = useMemo(() => {
    const emp = myWork?.employee ?? null;
    if (!myWork || !emp) {
      // 端点失败/人事未登记：给"未取得"版提示词，绝不退回角色族剧本（那里有编造单据与数量）
      return `核对 ${login.person || '本人'}（工号 ${login.employeeCode || '未取得'}）在「${login.roleName || '未选岗位'}」岗位的工作。\n`
        + '本人档案与工作记录本轮未取得（端点不可用或人事未登记）。请如实说明「未取得」，不得编造单据号、数量、金额、日期，也不得引用其他员工的数据。';
    }
    const mw = myWork;
    const lines: string[] = [];
    lines.push(`核对 ${emp.name}（工号 ${emp.code || '未取得'}）在「${mw.role.positionName || login.roleName || '未选岗位'}」岗位的工作。`);
    lines.push(`人事部门：${emp.department}；有效任职 ${mw.assignments.length} 条：${mw.assignments.map((a) => `${a.name}${a.kind === 'primary' ? '（主岗）' : ''}`).join('、') || '未取得'}。`);
    lines.push(`本角色族真实岗位 ${mw.positionScope.positions.length} 个、在岗 ${mw.positionScope.headcount} 人（只计在职）。`);
    // 2026-12-13 用户令：办公岗（采购/财务/仓库/经营…）本就不报工，绝不再写「近 90 天无报工与工时记录」这类空话；
    // 只有现场追溯岗（workTracked）才写报工口径。
    if (mw.role.workTracked) {
      if (mw.myWork.hasRecords) {
        const top = mw.myWork.processes.slice(0, 5).map((p) => `${p.name || '工序' + p.code} ${Math.round(p.minutes / 60 * 10) / 10}h`).join('、');
        lines.push(`本人近 ${mw.myWork.windowDays} 天：报工 ${mw.myWork.reports} 笔、出勤 ${mw.myWork.workDays} 天、工时 ${Math.round(mw.myWork.minutes / 60 * 10) / 10} 小时；主要工序：${top || '未取得'}。`);
      } else {
        lines.push(`本人近 ${mw.myWork.windowDays} 天报工与工时记录为空（labor_entry / statWorkerDaily 均无该员工记录）。`);
      }
    }
    // 待办：只有派工相关岗才有派工待办口径；其它岗 reason 为空，不输出这一行。
    if (mw.pending.reason) lines.push(`待办：${mw.pending.reason}。`);
    // 2026-12-13：企业管理（ROLE-25）是最高权限管理岗，核对重点是跨部门对口径，
    // 不是「本人做了几笔」。把核对口径直接写进提示词初值，点「执行核对」即可用。
    if (mw.role.roleId === 'ROLE-25') {
      lines.push('核对重点（跨部门对口径）：①未交订单的欠量有没有对应排产与报工，缺口在计划端还是现场；'
        + '②采购未收满的料是否卡住上述订单齐套；③报工笔数与工时是否与订单产出同向。');
      lines.push('逐条给结论（一致 / 差多少），引用具体订单号、采购单号与数值；本系统没给到的关联（如 BOM 用料、订单级报工）写「未取得」。');
    }
    lines.push('请只核对以上事实；缺数据的项写「未取得」，不要编造单据号、数量、金额、日期，也不得引用其他员工的数据。');
    return lines.join('\n');
  }, [myWork, login.roleName]);

  /**
   * 派工开单（P12-2 UI）：只有计划员/车间主任/班组长可见。
   * 候选来自 page/dispatch/candidates（未交订单∩排产工序，真数），被派人从真实名册选。
   */
  // 2026-12-13：ROLE-25「企业管理」为最高权限，同样可派工
  const canDispatch = ['ROLE-06', 'ROLE-07', 'ROLE-08', 'ROLE-25'].includes(myWork?.role.roleId ?? '');
  const [candidates, setCandidates] = useState<Array<{ orderNo: string; productCode: string; plannedQty: number; due: string | null; processes: Array<{ code: string; name: string }> }>>([]);
  const [candErr, setCandErr] = useState('');
  const [pick, setPick] = useState<{ orderNo: string; productCode: string; processCode: string; assigneeCode: string; qty: string }>({ orderNo: '', productCode: '', processCode: '', assigneeCode: '', qty: '' });
  const [dispatchMsg, setDispatchMsg] = useState('');
  const loadCandidates = () => {
    setCandErr('');
    liveClient.get<{ rows: typeof candidates }>('page/dispatch/candidates', { limit: 20 })
      .then((d) => setCandidates(d.rows ?? []))
      .catch(() => setCandErr('候选读取失败'));
  };
  const submitDispatch = async () => {
    if (!pick.orderNo || !pick.processCode || !pick.assigneeCode) { setDispatchMsg('请选订单、工序和被派人'); return; }
    try {
      const r = await liveClient.post<{ dispatchNo: string }>('page/dispatch/create', {
        dispatchDate: new Date().toISOString().slice(0, 10),
        dispatchedBy: login.employeeCode || '',
        items: [{ orderNo: pick.orderNo, productCode: pick.productCode, processCode: pick.processCode,
                  assigneeCode: pick.assigneeCode, plannedQty: pick.qty ? Number(pick.qty) : undefined }],
      });
      setDispatchMsg(`已开单 ${r.dispatchNo}`);
      setPick({ orderNo: '', productCode: '', processCode: '', assigneeCode: '', qty: '' });
      setMyWorkTick((v) => v + 1);
    } catch (e) {
      setDispatchMsg(`开单失败：${(e as Error).message.slice(0, 80)}`);
    }
  };

  /** 待办是否有真源：端点明确回 pendingSupported=false（实测 5 张派工表 0 行）。 */
  const pendingSupported = workbench?.pendingSupported === true;
  /** N01：来源计数（派工 / 协同 / 审批）与去来源页链接——空态与抽屉共用同一份真值。 */
  const todoView = todoSourceView(myWork);

  /**
   * 生产任务与现场报工块只对「计划 + 车间一线」有意义（2026-12-13 用户令：
   * 对岗位无意义的块整块不渲染）。采购/仓库/财务/经营等岗不显示该块。
   */
  const PRODUCTION_ROLES = ['ROLE-06', 'ROLE-07', 'ROLE-08', 'ROLE-09', 'ROLE-10', 'ROLE-11', 'ROLE-12'];
  const showProduction = PRODUCTION_ROLES.includes(role?.id ?? '');

  const profile = (role && roleProfiles[role.id as keyof typeof roleProfiles]) ?? {
    tone: 'plan', badge: '岗', tagline: role?.goal ?? '', metricDefs: [] as Array<{ label: string; dimension: string; match?: string; note: string }>, entryNote: '',
  };

  /** 视觉稿 bucketMatch：dimension=kind 按 kind 精确匹配；dimension=stage 按 stage 包含匹配；total 不筛。 */
  const bucketMatch = (t: RoleTask, b: { dimension: string; match?: string } | null): boolean => {
    if (!b) return true;
    if (b.dimension === 'total') return true;
    if (b.dimension === 'kind') return (t.kind ?? '') === (b.match ?? '');
    if (b.dimension === 'stage') return (t.stage ?? '').includes(b.match ?? '');
    return true;
  };

  const filtered = useMemo(() => {
    if (!role) return [];
    if (!bucket) return role.tasks;
    return role.tasks.filter((t) => bucketMatch(t, bucket));
  }, [role, bucket]);

  /**
   * 指标卡 → 待办表联动（视觉稿 openBucket 三动作）：
   * ① 切 mode='objects'（聚焦待办事项视图）② 设 bucket 筛选 ③ focusTask 对准首项（AI 核对区跟随）。
   * total 维度点开 = 看全部（清筛选），同视觉稿。
   */
  const openBucket = (def: { label: string; dimension: string; match?: string }): void => {
    if (bucket && bucket.label === def.label) { setBucket(null); return; } // 再点一次取消
    const next = def.dimension === 'total' ? null : { dimension: def.dimension, match: def.match, label: def.label };
    const list = (next ? (role?.tasks ?? []).filter((t) => bucketMatch(t, next)) : (role?.tasks ?? []));
    setBucket(next);
    setMode('objects');
    setFocusTask(list[0]?.document ?? '');
  };

  const workspaceRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!role) return [];
    return role.pages.filter((p) => !q || p.name.toLowerCase().includes(q) || role.preparation.toLowerCase().includes(q));
  }, [role, query]);

  /**
   * 切岗位 = 切登录人（视觉稿口径：人员按岗位归属）。
   * `staffByRole` 在「角色族 ↔ 员工」映射建立前恒返回 null（见 `loginSession.ts:80` 注释），
   * 此时**必须置空而不是沿用上一个人的名字**——否则切到 ROLE-09 仍显示 ROLE-06 的人 = 岗位与人错配的假象。
   * 顶栏按 loginSession 既有口径显示「未选择人员」。
   */
  /**
   * P11（2026-12-13 用户令）：岗位视图只在**本人有效任职**之间切换，绝不替换登录人。
   * 原实现（switchRole）会调 staffByRole 挑一个该角色族的人写进登录态 —— 等于以别人身份办事，已删除。
   */
  const selfEntry = staff.find((item: { code?: string; name: string }) => (login.employeeCode ? item.code === login.employeeCode : item.name === login.person)) ?? null;
  const selfPositions = selfEntry?.positions ?? [];
  const switchPosition = (positionCode: string): void => {
    const hit = selfPositions.find((p: { code?: string; name: string; roleId?: string }) => p.code === positionCode || p.name === positionCode);
    if (!hit) return;
    const next: LoginState = {
      ...login,
      role: hit.roleId || '',
      roleName: hit.name,
    };
    writeLogin(next);
    setLogin(next);
    setBucket(null);
  };

  // F112 §4①：未选人员 → 工作台引导态（不是报错态）：一句提示 + 12 域直达卡片（上线门面）。
  if (!login.person) {
    return (
      <section className="role-home role-home-compact" data-testid="role-home">
        <p className="role-home-entry-note" data-testid="role-home-entry">{ROLE_HOME_ENTRY}</p>
        <section className="surface" aria-label="工作台引导">
          <h2>欢迎使用工作台</h2>
          <p>选择左上角人员后，这里显示你的岗位待办与常用入口。</p>
          <a className="button primary" href="#/page/session-preview">选择人员进入工作台</a>
          <h3>先看看各业务域</h3>
          <WorkbenchGuideCards />
        </section>
      </section>
    );
  }
  // F112 §4②：选了人员但无角色视图 → 岗位名 + 本岗位暂无专属视图 + 同样的域直达（不是空白）。
  if (!role) {
    return (
      <section className={`role-home role-home-compact${readOnly ? ' is-readonly' : ''}`} data-testid="role-home">
      {readOnly ? <div className="role-home-readonly-mark" aria-hidden="true">他人岗位 · 只读</div> : null}
      {readOnly ? (
        <div className="role-home-readonly-bar" role="status">
          正在浏览「{otherRole?.name}」的岗位视图（只读）。此视图不属于当前登录人
          {login.person ? `（${login.person}${login.roleName ? ' · ' + login.roleName : ''}）` : ''}：
          AI 采纳/退回/转交已禁用，不会写入任何业务记录。
          <button type="button" onClick={() => setOtherRoleId('')}>返回我的岗位</button>
        </div>
      ) : null}
        <p className="role-home-entry-note" data-testid="role-home-entry">{ROLE_HOME_ENTRY}</p>
        <section className="surface">
          <h2>本岗位无对应角色视图</h2>
          <p className="role-home-demo-note">（演示：当前未选岗位）当前登录岗位「{login.roleName || '未选岗位'}」（工号 {login.employeeCode || '—'}）在角色族里没有对应视图。</p>
          <p>请重新选择人员与岗位；若该岗位确实需要视图，请先在岗位映射里补齐。</p>
          <a className="button primary" href="#/page/session-preview">选择岗位查看演示视图</a>
          <h3>各业务域直达</h3>
          <WorkbenchGuideCards />
        </section>
      </section>
    );
  }

  return (
    <section className={`role-home role-home-compact${readOnly ? ' is-readonly' : ''}`} data-testid="role-home">
      {readOnly ? <div className="role-home-readonly-mark" aria-hidden="true">他人岗位 · 只读</div> : null}
      {readOnly ? (
        <div className="role-home-readonly-bar" role="status">
          正在浏览「{otherRole?.name}」的岗位视图（只读）。此视图不属于当前登录人
          {login.person ? `（${login.person}${login.roleName ? ' · ' + login.roleName : ''}）` : ''}：
          AI 采纳/退回/转交已禁用，不会写入任何业务记录。
          <button type="button" onClick={() => setOtherRoleId('')}>返回我的岗位</button>
        </div>
      ) : null}
      {/* P13：页面入口说明（自指+跨域子链路已整条移除） */}
      <p className="role-home-entry-note" data-testid="role-home-entry">{ROLE_HOME_ENTRY}</p>
      {/* ① heading：kicker + h1 + goal + boundary + 岗位视图（视觉稿 25 岗下拉） */}
      <header className="role-home-heading">
        <div className="role-home-goal">
          <p className="role-home-kicker">岗位工作台</p>
          <h1>我的工作</h1>
          <p><strong>{role.goal}</strong></p>
          <p className="role-home-boundary">准备：{role.preparation} · {role.boundary}</p>
        </div>
        <label>
          <span>岗位视图</span>
          {selfPositions.length > 1 ? (
            <select value={login.roleName} onChange={(e) => switchPosition(e.target.value)} aria-label="岗位视图" data-testid="role-select">
              {selfPositions.map((p: { code?: string; name: string }) => (
                <option key={p.code || p.name} value={p.name}>{p.name}</option>
              ))}
            </select>
          ) : (
            <input value={login.roleName || '未选岗位'} readOnly aria-label="岗位视图" data-testid="role-select" />
          )}
          <small>
            {selfPositions.length > 1
              ? `只显示本人 ${selfPositions.length} 条在职任职，可在这几条之间切换；不会切换到别人的岗位。`
              : '已按人事任职锁定本人在职岗位；要看别的岗位须重新选择人员（留痕）。'}
          </small>
        </label>
        {ALLOW_OTHER_ROLE_BROWSE ? (
          <label>
            <span>查看其他岗位（只读）</span>
            <select value={otherRoleId} onChange={(e) => setOtherRoleId(e.target.value)} aria-label="查看其他岗位（只读）">
              <option value="">不浏览（停在本人岗位）</option>
              {ROLE_GROUPS.map((g) => (
                <optgroup key={g.id} label={g.label}>
                  {g.roles.filter((r) => r.id !== login.role).map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <small>只读浏览，带水印、禁用采纳，不改变登录人。</small>
          </label>
        ) : null}
        <div className="role-home-head-actions">
          <button type="button" className="button" onClick={() => setDrawerOpen(true)}>口径与来源</button>
        </div>
      </header>

      {/* ② 身份卡（视觉稿 83 行同款：small=岗位名·id，strong=tagline，p=entryNote；指标 label+count 项+note 三层） */}
      <section className={`role-home-identity tone-${profile.tone}`} aria-label="岗位身份与当前指标" data-testid="role-home-identity">
        <div className="role-home-id-badge" aria-hidden="true">{profile.badge}</div>
        <div className="role-home-id-main">
          <small>{role.name} · {role.id}</small>
          <strong>{profile.tagline}</strong>
          {profile.entryNote ? <p>{profile.entryNote}</p> : null}
        </div>
        <div className="role-home-id-metrics">
          {workbench?.metrics?.length ? (
            /* 2026-12-13：端点给了本岗真值指标（如 ROLE-25 经营面卡点）就直接用真数，
               不再走 role.tasks 维度（那批 tasks 全空，三张卡会恒「—」）。 */
            workbench.metrics.map((m) => (
              <button
                key={m.label}
                type="button"
                className="role-home-metric"
                onClick={() => { if (m.href) window.location.hash = `#${m.href}`; }}
                title={m.note}
                data-testid={`role-metric-${m.label}`}
              >
                <span>{m.label}</span>
                <strong>{m.value.toLocaleString('zh-CN')}</strong>
                <small>{m.note}</small>
              </button>
            ))
          ) : profile.metricDefs.map((def) => {
            /**
             * 待办无真源时显示 `—` 而不是 `0 项`：`0 项` 意味着「查了，确实是 0」，
             * 而实际是「这块数据在新系统还没产生」——两者不可混。有真源时才现算。
             */
            const value = pendingSupported ? metricValue(def, role) : null;
            return (
              <button
                key={def.label}
                type="button"
                className={`role-home-metric${bucket && bucket.label === def.label ? ' is-on' : ''}`}
                onClick={() => openBucket(def)}
                title={value === null ? `${def.note}；本岗待办库内无源` : `${def.note}；点一下看这 ${value} 项`}
                data-testid={`role-metric-${def.label}`}
              >
                <span>{def.label}</span>
                <strong>{value === null ? '—' : `${value} 项`}</strong>
                <small>{def.note}</small>
              </button>
            );
          })}
        </div>
      </section>

      {/* ②.4 角色族实际岗位（F27 ④：workbench.positions 已返回但从未展示——补齐缺失端面。
          数据 = role-workbench-summary 真岗位（tier REAL/LEG + 部门 + 在岗数），零新增请求。 */ }
      {workbench && workbench.positions.length > 0 ? (
        <details className="surface role-home-family" data-testid="role-family-positions">
          <summary>
            本角色族实际岗位 · {workbench.positionCount} 个 / 在岗 {workbench.headcount} 人
            <small>点开展开 {role.name} 族下全部真实岗位（含部门与在岗数）</small>
          </summary>
          <div className="role-home-table-scroll">
            <table>
              <thead>
                <tr><th>岗位</th><th>部门</th><th>口径</th><th>在岗</th></tr>
              </thead>
              <tbody>
                {workbench.positions.map((pos) => (
                  <tr key={pos.code || pos.name}>
                    <td data-label="岗位">{pos.name}</td>
                    <td data-label="部门">{pos.department ?? '未分部门'}</td>
                    <td data-label="口径">{pos.tier === 'REAL' ? '档案岗' : '一线岗'}</td>
                    <td data-label="在岗">{pos.headcount > 0 ? `${pos.headcount} 人` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <small>「一线岗」= 车间工种（0299 部门，现有数据排班实用名）；「档案岗」= 组织档案岗位。两写法并存属真实双源，视图层按角色族抹平。</small>
        </details>
      ) : null}

      {/* ②.4 P11：本人真实工作事实——只对按报工统计的车间岗显示；
          办公岗不报工，渲染这块只会产出「无报工记录」的空话（用户 2026-12-13 17:12 指正） */}
      {(myWork?.role.workTracked || myWork?.myWork.hasRecords) ? (
      <section className="surface role-home-mywork" data-testid="role-home-mywork">
        <h2>我的实际工作（近 {myWork?.myWork.windowDays ?? 90} 天）</h2>
        {myWorkError ? <p className="role-home-boundary">{myWorkError}</p> : null}
        {!myWork && !myWorkError ? <p className="role-home-boundary">正在按本人工号读取现有记录…</p> : null}
        {myWork && myWork.employee ? (
          <>
            <p className="role-home-boundary">
              工号 {myWork.employee.code || '未取得'} · 人事部门 {myWork.employee.department}
              {myWork.employee.departmentIsLegacy ? '（迁移兜底部门，应为未分部门）' : ''} · 有效任职{' '}
              {myWork.assignments.length ? myWork.assignments.map((a) => `${a.name}${a.kind === 'primary' ? '（主岗）' : ''}`).join('、') : '无记录'}
            </p>
            {myWork.myWork.hasRecords ? (
              <>
                <p>
                  报工 <strong>{myWork.myWork.reports}</strong> 笔 · 出勤 <strong>{myWork.myWork.workDays}</strong> 天 · 工时{' '}
                  <strong>{Math.round((myWork.myWork.minutes / 60) * 10) / 10}</strong> 小时
                  {myWork.myWork.lastDay ? `（最近 ${myWork.myWork.lastDay}）` : ''}
                </p>
                {myWork.myWork.processes.length ? (
                  <p className="role-home-boundary">
                    主要工序：
                    {myWork.myWork.processes.slice(0, 6).map((p) => (
                      <span key={p.code} style={{ marginRight: 10 }}>
                        {p.name || `工序${p.code}`} {Math.round((p.minutes / 60) * 10) / 10}h · {p.share}%
                      </span>
                    ))}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="role-home-boundary">
                本人近 {myWork.myWork.windowDays} 天无报工与工时记录。
              </p>
            )}
            {myWork.pending.relevant !== false && (myWork.pending.reason || myWork.pending.todos?.length) ? <p className="role-home-boundary" data-testid="role-home-pending-reason">
              待办：{myWork.pending.todos?.length
                ? myWork.pending.reason
                : myWork.pending.supported
                  ? `派工表已有数据（${Object.values(myWork.pending.rows).reduce((a, b) => a + b, 0)} 行）`
                  : myWork.pending.reason}
            </p> : null}
            {myWork.pending.todos?.length ? (
              <div className="role-home-todos" data-testid="role-home-todos">
                <table>
                  <thead><tr><th>派工单</th><th>订单</th><th>产品</th><th>工序</th><th>计划量</th><th>状态</th><th>操作</th></tr></thead>
                  <tbody>
                    {myWork.pending.todos.map((t) => (
                      <tr key={t.id}>
                        <td>{t.dispatchNo}</td>
                        <td>{t.orderNo || '—'}</td>
                        <td>{t.productCode || '—'}</td>
                        <td>{t.processName || `工序${t.processCode}`}</td>
                        <td>{t.plannedQty === null ? '—' : t.plannedQty.toLocaleString('zh-CN')}</td>
                        <td>{t.status === 'pending' ? '待开工' : '已开工'}</td>
                        <td>
                          <button type="button" onClick={async () => {
                            try {
                              await liveClient.post('page/dispatch/done', { itemId: t.id, by: login.employeeCode || '' });
                              setMyWorkTick((v) => v + 1);
                            } catch { setMyWorkError('报完工失败，请重试'); }
                          }}>报完工</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {myWork.pending.relevant !== false && !myWork.pending.supported && myWork.pending.base ? (
              <p className="role-home-boundary" data-testid="role-home-pending-base">
                可派工底数：未交订单 <strong>{myWork.pending.base.pendingOrders.toLocaleString('zh-CN')}</strong> 张，其中有排产工序{' '}
                <strong>{myWork.pending.base.withSchedule.toLocaleString('zh-CN')}</strong> 张、无排产记录{' '}
                <strong>{myWork.pending.base.withoutSchedule.toLocaleString('zh-CN')}</strong> 张（需线下派工单补录）。
                {myWork.pending.base.note}
              </p>
            ) : null}
          </>
        ) : null}
      </section>
      ) : null}

      {/* ②.46 B03：协同待办（我的待办=协同任务本体派生视图；现空态给三类来源计数 + 去来源页） */}
      {myWork?.derivedViews?.myTodo ? (() => {
        const todo = myWork.derivedViews!.myTodo!;
        const sc = todo.sourceCounts;
        const statusLabel = (st: string) => st === 'in_progress' ? '进行中' : st === 'blocked' ? '受阻' : '待办';
        return (
          <section className="surface role-home-collab-todos" data-testid="role-home-collab-todos">
            <h2>协同待办（任务本体视图）</h2>
            {todo.total > 0 ? (
              <>
                <p className="role-home-boundary" data-testid="role-home-collab-summary">
                  共 <strong>{todo.total}</strong> 条（待办 {todo.byStatus.pending} / 进行中 {todo.byStatus.in_progress} / 受阻 {todo.byStatus.blocked}）：
                  承接人=本人或岗位匹配（{todo.positions.length ? todo.positions.join('、') : '未登记岗位'}）且状态不为已完成。
                  {todo.truncated ? `当前显示前 ${todo.items.length} 条。` : ''}
                  {' '}来源计数：派工 {sc.dispatch} · 协同 {sc.collaboration} · 审批 {sc.approval}。
                </p>
                <div className="role-home-table-scroll">
                  <table>
                    <thead><tr><th>协同任务</th><th>交出 → 接收</th><th>来源单据</th><th>时限</th><th>状态</th><th>办理</th></tr></thead>
                    <tbody>
                      {todo.items.map((t) => (
                        <tr key={t.id}>
                          <td data-label="协同任务">{t.title}<small>{t.id}</small></td>
                          <td data-label="交出 → 接收">{t.fromRole} → {t.toRole}</td>
                          <td data-label="来源单据">{t.sourceId || '—'}<small>{t.sourceTitle || t.sourceKind || '来源未取得'}</small></td>
                          <td data-label="时限">{t.dueAt ? t.dueAt.slice(0, 16).replace('T', ' ') : '未设时限'}</td>
                          <td data-label="状态">{statusLabel(t.status)}</td>
                          <td data-label="办理"><a href={t.sourceHref || '#/page/collaboration'}>{t.sourceHref ? '去来源单据' : '跨岗协同'}</a></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="role-home-boundary"><a href="#/page/collaboration">去跨岗协同查看全部 →</a></p>
              </>
            ) : (
              <p className="role-home-boundary" data-testid="role-home-todo-empty">
                当前没有派到本人或本岗位的协同任务。待办来源计数：派工 <strong>{sc.dispatch}</strong> · 协同 <strong>{sc.collaboration}</strong> · 审批 <strong>{sc.approval}</strong>。
                {' '}去来源页：{todo.sources.filter((x) => x.key !== 'collaboration').map((x) => (
                  <span key={x.key}><a href={x.href}>{x.label}</a> · </span>
                ))}<a href="#/page/collaboration">跨岗协同</a>
              </p>
            )}
          </section>
        );
      })() : null}

      {/* ②.45 P12-2：派工开单（仅计划员/车间主任/班组长） */}
      {canDispatch ? (
        <details className="surface role-home-dispatch" data-testid="role-home-dispatch" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && !candidates.length) loadCandidates(); }}>
          <summary>派工开单（{myWork?.role.roleId} · {login.person || '未选人'}）</summary>
          {candErr ? <p className="role-home-boundary">{candErr}</p> : null}
          <p className="role-home-boundary">
            候选 = 未交订单 ∩ 有排产工序（真实数据）。派工数量由你填；被派人只能选在职员工。
          </p>
          <div className="role-home-dispatch-form">
            <label>订单
              <select value={pick.orderNo} onChange={(e) => {
                const c = candidates.find((x) => x.orderNo === e.target.value);
                setPick({ orderNo: e.target.value, productCode: c?.productCode ?? '', processCode: c?.processes?.[0]?.code ?? '', assigneeCode: pick.assigneeCode, qty: '' });
              }}>
                <option value="">请选择</option>
                {candidates.map((c) => <option key={c.orderNo} value={c.orderNo}>{c.orderNo} · {c.productCode}</option>)}
              </select>
            </label>
            <label>工序
              <select value={pick.processCode} onChange={(e) => setPick({ ...pick, processCode: e.target.value })}>
                <option value="">请选择</option>
                {(candidates.find((c) => c.orderNo === pick.orderNo)?.processes ?? []).map((p) => (
                  <option key={p.code} value={p.code}>{p.name || p.code}（{p.code}）</option>
                ))}
              </select>
            </label>
            <label>被派人
              <select value={pick.assigneeCode} onChange={(e) => setPick({ ...pick, assigneeCode: e.target.value })}>
                <option value="">请选择</option>
                {staff.map((s) => <option key={s.code || s.name} value={s.code || ''}>{s.name}{s.code ? ` · ${s.code}` : ''}</option>)}
              </select>
            </label>
            <label>计划量
              <input value={pick.qty} onChange={(e) => setPick({ ...pick, qty: e.target.value })} placeholder="可留空" />
            </label>
            <button type="button" onClick={submitDispatch}>开单</button>
          </div>
          {dispatchMsg ? <p className="role-home-boundary" role="status">{dispatchMsg}</p> : null}
        </details>
      ) : null}

      {/* ②.5 AI 辅助核对（视觉稿 85 行：AiRoleReview，岗位核对任务选择+提示词+结果） */}
      <AiRoleReview key={role.id} roleId={role.id} role={login.roleName || role.name} group={groupOfRole(role.id)} tasks={role.tasks as never} selectedTask={focusTask} onSelectTask={(id: string) => setFocusTask(String(id))} promptSeed={promptSeed} sourceText={myWork ? '未取得（本岗无挂单据；核对依据见上方本人真实记录）' : '未取得（本人档案/工作记录本轮读不到）'} employeeCode={login.employeeCode || ''} readOnly={readOnly} />

      {/* ②.6 岗位族专属办理路线（视觉稿 86-88 行：销售族/采购族/结算族各一张 surface） */}
      {['ROLE-01', 'ROLE-02', 'ROLE-03'].includes(role.id) ? (
        <section className="surface">
          <h2>需求与报价路线</h2>
          <p>进入各自工作区核对需求与报价。</p>
          <a className="button primary" href="#/page/demand-conversion">打开需求与报价路线</a>{' '}
          <a className="button" href="#/more/order-journey">查看订单跟进</a>{' '}
          <a className="button" href="#/page/sales-risk-overview">查看履约风险与交接</a>
        </section>
      ) : null}
      {['ROLE-13', 'ROLE-14'].includes(role.id) ? (
        <section className="surface">
          <h2>采购办理路线</h2>
          <p>查看采购需求、采购单与收货环节。</p>
          <a className="button primary" href="#/purchase/order-review">打开采购办理路线</a>{' '}
          <a className="button" href="#/purchase/journeys">查看采购到货跟进</a>{' '}
          <a className="button" href="#/page/subcontract-journey">查看委外加工跟进</a>
        </section>
      ) : null}
      {['ROLE-17', 'ROLE-18', 'ROLE-19'].includes(role.id) ? (
        <section className="surface">
          <h2>结算与收付款路线</h2>
          <p>查看结算、发票、收付款及核销环节。</p>
          <a className="button primary" href="#/finance/task-route">打开财务办理路线</a>{' '}
          <a className="button" href="#/finance/settlement-source">查看结算收款跟进</a>{' '}
          <a className="button" href="#/finance/cost-history">查看成本方案对比</a>
        </section>
      ) : null}

      {/* ③ 生产任务与现场报工（视觉稿第一张 surface：入口横向按钮，role-home-links 同款布局）
          2026-12-13 用户令：对岗位无意义的块整块不渲染——只有计划与车间一线岗有排程/派工/报工动线，
          办公岗（采购/财务/仓库）与经营管理岗不给这块。 */}
      {showProduction ? (
      <section className="surface role-home-prod" data-testid="role-prod">
        <div className="section-heading">
          <h2>生产任务与现场报工</h2>
          <span>查看生产计划、派工任务和报工环节。</span>
        </div>
        <div className="role-home-links">
          {productionEntries(role).map((entry) => (
            <a key={entry.name} className="button" href={`#${entry.href}`} title={entry.note}>
              {entry.name}
            </a>
          ))}
        </div>
      </section>
      ) : null}

      {/* ④ modes 三 tab（视觉稿：工作台 / 待办事项 / 专业工作区） */}
      <nav className="role-home-modes" aria-label="我的工作入口">
        {MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            aria-pressed={mode === m.key}
            onClick={() => setMode(m.key)}
          >
            {m.label}
          </button>
        ))}
      </nav>

      {mode === 'tasks' || mode === 'objects' ? (
        <>
          {/* ⑤ 待办任务（surface：队列摘要 + 表）—— 视觉稿口径：list-head 带 local 说明 + bucket chip 带 AI 对准信息 */}
          <section className="surface" data-testid="role-tasks">
            <div className="role-home-list-head">
              <div>
                <h2>待办任务</h2>
                <span className="role-home-local" title={workbench?.note ?? undefined}>
                  按当前办理记录继续{workbench
                    ? workbench.positionCount > 0
                      ? ` · 本岗在岗 ${workbench.headcount} 人 / ${workbench.positionCount} 个岗位`
                      : ' · 本岗在 真实岗位里无对应岗位'
                    : ''}{role.tasks.length ? ` · 本岗 ${role.tasks.length} 项${bucket ? `，当前显示 ${filtered.length} 项` : ''}` : ''}
                </span>
              </div>
              <div className="role-home-list-actions">
                <button type="button" className="button" onClick={() => setMode('workspaces')} title="选择其他工作区">选择其他工作区</button>
              </div>
            </div>
            {bucket ? (
              <p className="role-home-bucket-chip" role="status">
                已按「{bucket.label}」筛选 · 显示 {filtered.length} 项{focusTask ? ` · AI 已对准 ${focusTask}` : ''}
                <button type="button" onClick={() => setBucket(null)}>看全部 {role.tasks.length} 项</button>
              </p>
            ) : null}
            <p className="role-home-queue-summary" role="status">
              {filtered.length === 0
                ? `本岗暂无待办 · 来源计数：派工 ${todoView.counts.dispatch} · 协同 ${todoView.counts.collaboration} · 审批 ${todoView.counts.approval}`
                : `共 ${filtered.length} 项待办任务 · 按交期排序 · 办完当前环节回到本页看下一项`}
            </p>
            <div className="role-home-table-scroll">
              <table data-testid="role-task-table">
                <thead>
                  <tr>
                    <th>办理任务</th>
                    <th>数量</th>
                    <th>当前状态</th>
                    <th>下一步责任岗</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={`${t.document}-${t.title}`}>
                      <td data-label="办理任务">{t.title}<small>{t.document} · {t.kind ?? ''} · {t.stage ?? ''}</small></td>
                      <td data-label="数量">{t.quantity ?? '—'}</td>
                      <td data-label="当前状态"><span className="role-home-state">{t.status}</span></td>
                      <td data-label="下一步责任岗">{t.nextRole}</td>
                      <td className="role-home-row-action"><a className="link" href={`#${routeOf(t.href)}`}>进入办理</a></td>
                    </tr>
                  ))}
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="role-home-empty">
                        {bucket ? (
                          <p>该筛选下暂无待办。<button type="button" className="link" onClick={() => setBucket(null)}>看全部</button></p>
                        ) : (
                          <div data-testid="role-home-task-empty">
                            <p>
                              <strong>本岗暂无待办</strong>（派工 <strong>{todoView.counts.dispatch}</strong> · 协同{' '}
                              <strong>{todoView.counts.collaboration}</strong> · 审批{' '}
                              <strong>{todoView.counts.approval}</strong>）
                            </p>
                            <p className="compact-muted">
                              待办来自派工单、跨岗协同任务与待审批；当前没有派到本人或本岗位的未办结任务。去来源页：
                              {todoView.sources.map((s, i) => (
                                <span key={s.key}>
                                  {i > 0 ? ' · ' : ''}
                                  <a href={s.href}>{s.label}</a>（{s.count}）
                                </span>
                              ))}
                            </p>
                          </div>
                        )}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          <p className="role-home-task-foot">
            {filtered.length === 0
              ? `待办按交期排列；派工开单或协同任务派到本人/本岗位后自动出现在本页。当前环节办完回到本页看下一项。`
              : `本岗 ${filtered.length} 项待办${bucket ? `（按「${bucket.label}」筛选）` : ''}；每项已标当前状态与下一步责任岗，数量与状态以对应工作区记录为准。`}
          </p>

          {/* ⑤.2 关闭余量恢复与重新排程（视觉稿待办区第二张表 + 恢复步骤 details） */}
          {role.id === 'ROLE-06' ? (
            <>
              <div className="role-home-table-scroll" data-testid="recovery-table">
                <h3>关闭余量恢复与重新排程</h3>
                <table>
                  <thead>
                    <tr>
                      <th>办理任务</th>
                      <th>当前状态</th>
                      <th>本次范围</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>关闭余量恢复与重新排程<small>原关闭 → 新排程 → 现场</small></td>
                      <td>尚未接收本次恢复结果<small>下一步：进入原关闭恢复任务</small></td>
                      <td>目标恢复5支 · 拟拆分3＋2支</td>
                      <td className="role-home-row-action"><a className="link" href="#/production/correction-recovery">继续余量恢复与排程</a></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <details className="role-home-recovery-steps">
                <summary>查看恢复与现场接力步骤</summary>
                <p>按恢复事项逐步查看：先看当前由谁办理，再看下一步交给哪个岗位；办理完成后回到任务全程查看整体进度。</p>
                <ol>
                  <li aria-current="step"><div><small>余量责任岗 · 当前步骤</small><strong>从原关闭恢复</strong><span>尚未接收本次恢复结果</span></div><a href="#/production/correction-recovery">进入原关闭恢复任务 →</a></li>
                  <li><div><small>生产计划</small><strong>冻结并比较新候选</strong><span>尚未产生本步结果</span></div><small>先在原关闭恢复任务核对本次状态。已有恢复记录时，读取并交接本次新意图。</small></li>
                  <li><div><small>排程执行岗</small><strong>独立审核后采纳3＋2</strong><span>尚未产生本步结果</span></div><small>先完成本次冻结与固定仿真，再核对同一候选范围的容量版本。</small></li>
                  <li><div><small>派工接力岗</small><strong>查看实际新安排</strong><span>尚未产生本次新安排</span></div><small>先由排程执行岗独立核批并实际采纳，再交派工接力岗读取。</small></li>
                  <li><div><small>实际作业员工</small><strong>现场重核后开始</strong><span>尚未实际开始</span></div><small>先由派工接力岗有权读取本次实际新安排，再交现场开始。</small></li>
                </ol>
              </details>
            </>
          ) : null}
          </section>
        </>
      ) : null}

      {mode === 'tasks' || mode === 'workspaces' ? (
        <>
          {/* ⑥ 本岗工作区（surface：搜索 + 工作区表） */}
          <section className="surface role-home-catalog" data-testid="role-catalog">
            <header>
              <h2>本岗工作区</h2>
              <small>按 {role.name} 的办理动线组织</small>
            </header>
            <div className="role-home-search">
              <label>
                <span>查找本岗位入口</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="工作区名称 / 办理内容"
                  aria-label="查找本岗位入口"
                  data-testid="role-search"
                />
              </label>
            </div>
            <div className="role-home-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>工作区</th>
                    <th>办理内容</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {workspaceRows.map((p) => (
                    <tr key={p.href}>
                      <td data-label="工作区">{p.name}</td>
                      <td data-label="办理内容">{role.preparation}</td>
                      <td className="role-home-row-action"><a className="link" href={`#${routeOf(p.href)}`}>进入</a></td>
                    </tr>
                  ))}
                  {workspaceRows.length === 0 ? (
                    <tr><td colSpan={3} className="role-home-empty"><p>没有匹配「{query}」的工作区。</p></td></tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      {/* N01：右侧「口径与来源」抽屉（说明待办来源、空态原因、真实端点与边界；只读） */}
      {drawerOpen ? (
        <RoleHomeDrawer
          roleName={role.name}
          roleId={role.id}
          goal={role.goal}
          preparation={role.preparation}
          boundary={role.boundary}
          positionSummary={workbench
            ? `本角色族真实岗位 ${workbench.positionCount} 个 / 在岗 ${workbench.headcount} 人${workbench.note ? `；${workbench.note}` : ''}`
            : '岗位与在岗人数读取中（role-workbench-summary）'}
          counts={todoView.counts}
          sources={todoView.sources}
          onClose={() => setDrawerOpen(false)}
        />
      ) : null}
    </section>
  );
}

export default RoleHome;
