import React, { useEffect, useMemo, useState } from 'react';
import { readLogin, writeLogin, staffByRole, type LoginState } from '../../../lib/loginSession.js';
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
interface RoleWorkbench {
  roleId: string;
  headcount: number;
  positionCount: number;
  positions: Array<{ code: string; name: string; tier: string; headcount: number; department?: string | null }>;
  departments: Array<{ name: string; headcount: number }>;
  /** 本角色族是否存在「任务派到岗位/人」的真源。实测恒 false（5 张派工表 0 行），前端据此显示 `—` 而非 `0 项`。 */
  pendingSupported: boolean;
  pendingRows: Record<string, number>;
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
  { id: 'support', label: '人事、设备、能源与平台', roles: ['ROLE-20', 'ROLE-21', 'ROLE-22', 'ROLE-23', 'ROLE-24'] },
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

/** 派工真源行数合计（5 张表全 0 时用于页面写明「为什么空」）。 */
function pendingRowsTotal(rows: Record<string, number> | undefined): number {
  return Object.values(rows ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);
}

export function RoleHome(): React.ReactElement {
  const [login, setLogin] = useState<LoginState>(() => readLogin());
  const [mode, setMode] = useState<ModeKey>('tasks');
  /** 筛选桶（视觉稿 openBucket 口径：{dimension, match, label} 三元组，不是裸字符串）。 */
  const [bucket, setBucket] = useState<{ dimension: string; match?: string; label: string } | null>(null);
  const [focusTask, setFocusTask] = useState('');
  const [query, setQuery] = useState('');

  const role = useMemo(
    () => roles.find((r) => r.id === login.role) ?? roles.find((r) => r.id === 'ROLE-06') ?? roles[0],
    [login.role],
  );

  /**
   * 岗位/在岗人数真值（F10）。切岗位即重取；失败保持 null（页面显示「—」，不回落样例）。
   * 这里是本页**唯一**的网络请求，改前零请求。
   */
  const [workbench, setWorkbench] = useState<RoleWorkbench | null>(null);
  useEffect(() => {
    let alive = true;
    setWorkbench(null);
    liveClient
      .get<RoleWorkbench>('page/role-workbench-summary', { role: role.id })
      .then((d) => { if (alive) setWorkbench(d); })
      .catch(() => { if (alive) setWorkbench(null); });
    return () => { alive = false; };
  }, [role.id]);

  /** 待办是否有真源：端点明确回 pendingSupported=false（实测 5 张派工表 0 行）。 */
  const pendingSupported = workbench?.pendingSupported === true;

  const profile = roleProfiles[role.id as keyof typeof roleProfiles] ?? {
    tone: 'plan', badge: '岗', tagline: role.goal, metricDefs: [] as Array<{ label: string; dimension: string; match?: string; note: string }>, entryNote: '',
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
    const list = (next ? role.tasks.filter((t) => bucketMatch(t, next)) : role.tasks);
    setBucket(next);
    setMode('objects');
    setFocusTask(list[0]?.document ?? '');
  };

  const workspaceRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return role.pages.filter((p) => !q || p.name.toLowerCase().includes(q) || role.preparation.toLowerCase().includes(q));
  }, [role, query]);

  /**
   * 切岗位 = 切登录人（视觉稿口径：人员按岗位归属）。
   * `staffByRole` 在「角色族 ↔ 员工」映射建立前恒返回 null（见 `loginSession.ts:80` 注释），
   * 此时**必须置空而不是沿用上一个人的名字**——否则切到 ROLE-09 仍显示 ROLE-06 的人 = 岗位与人错配的假象。
   * 顶栏按 loginSession 既有口径显示「未选择人员」。
   */
  const switchRole = (roleId: string): void => {
    const holder = staffByRole(roleId);
    const target = roles.find((r) => r.id === roleId);
    const next: LoginState = {
      person: holder?.name ?? '',
      factory: login.factory,
      role: roleId,
      roleName: target?.name ?? login.roleName,
    };
    writeLogin(next);
    setLogin(next);
    setBucket(null);
  };

  return (
    <section className="role-home" data-testid="role-home">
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
          <select value={role.id} onChange={(e) => switchRole(e.target.value)} aria-label="岗位视图" data-testid="role-select">
            {ROLE_GROUPS.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {g.roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <small>按业务域与业务序分组（需求→报价→订单→工程→…→平台）；切换岗位同时切换顶栏登录人。</small>
        </label>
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
          {profile.metricDefs.map((def) => {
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
          <small>「一线岗」= 车间工种（0299 部门，老库排班实用名）；「档案岗」= 组织档案岗位。两写法并存属真实双源，视图层按角色族抹平。</small>
        </details>
      ) : null}

      {/* ②.5 AI 辅助核对（视觉稿 85 行：AiRoleReview，岗位核对任务选择+提示词+结果） */}
      <AiRoleReview key={role.id} roleId={role.id} role={role.name} group={groupOfRole(role.id)} tasks={role.tasks as never} selectedTask={focusTask} onSelectTask={(id: string) => setFocusTask(String(id))} />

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

      {/* ③ 生产任务与现场报工（视觉稿第一张 surface：入口横向按钮，role-home-links 同款布局） */}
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
                      : ' · 本岗在 80 个真实岗位里无对应岗位'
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
              {workbench && !workbench.pendingSupported
                ? `共 0 项待办任务 · 本岗待办库内无源（5 张派工表 ${pendingRowsTotal(workbench.pendingRows)} 行），产生后按交期排列`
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
                    <tr><td colSpan={5} className="role-home-empty"><p>该筛选下暂无待办。</p></td></tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          <p className="role-home-task-foot">
            {workbench && !workbench.pendingSupported
              ? `本岗 0 项待办：库内暂无「任务派到岗位/人」的数据（5 张派工表共 ${pendingRowsTotal(workbench.pendingRows)} 行），待办产生后在此按交期排列。`
              : `本岗 ${role.tasks.length} 项待办${bucket ? `，当前按「${bucket.label}」显示 ${filtered.length} 项` : ''}；每项已标当前状态与下一步责任岗，数量与状态以对应工作区记录为准。`}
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
    </section>
  );
}

export default RoleHome;
