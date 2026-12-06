import React, { useMemo, useState } from 'react';
import { readLogin, writeLogin, staffByRole, type LoginState } from '../../../lib/loginSession.js';
import { roleProfiles } from './roleProfiles.js';
import roleViews from './roleViews.json';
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
 * 诚实声明：待办/工作区数据源是 roleViews.json 视觉稿样例（页面底部已标注）；
 * 真实岗位待办接口上线后替换数据源。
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

const data = roleViews as { roles: RoleEntry[] };
const roles = data.roles;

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

/** 视觉稿「生产任务与现场报工」的四入口：计划员岗位示例是 查看齐套与排程/打开生产任务路线/查看生产单跟进/查看生产记录差异。按岗位 pages 前 4 项生成。 */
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

export function RoleHome(): React.ReactElement {
  const [login, setLogin] = useState<LoginState>(() => readLogin());
  const [mode, setMode] = useState<ModeKey>('tasks');
  const [bucket, setBucket] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const role = useMemo(
    () => roles.find((r) => r.id === login.role) ?? roles.find((r) => r.id === 'ROLE-06') ?? roles[0],
    [login.role],
  );
  const profile = roleProfiles[role.id as keyof typeof roleProfiles] ?? {
    tone: 'plan', badge: '岗', tagline: role.goal, metricDefs: [] as Array<{ label: string; dimension: string; match?: string; note: string }>, entryNote: '',
  };

  const filtered = useMemo(() => {
    let rows = role.tasks;
    if (bucket) {
      rows = rows.filter((t) => (t.kind ?? '').includes(bucket) || (t.stage ?? '').includes(bucket));
    }
    return rows;
  }, [role, bucket]);

  const workspaceRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return role.pages.filter((p) => !q || p.name.toLowerCase().includes(q) || role.preparation.toLowerCase().includes(q));
  }, [role, query]);

  /** 切岗位 = 切登录人（视觉稿口径：人员按岗位归属）。 */
  const switchRole = (roleId: string): void => {
    const holder = staffByRole(roleId);
    const target = roles.find((r) => r.id === roleId);
    const next: LoginState = {
      person: holder?.name ?? login.person,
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
            {roles.map((r) => {
              const holder = staffByRole(r.id);
              return (
                <option key={r.id} value={r.id}>
                  {holder ? `${r.name} · ${holder.name}` : r.name}
                </option>
              );
            })}
          </select>
          <small>切换岗位同时切换顶栏登录人（{login.factory}）。</small>
        </label>
      </header>

      {/* ② 身份卡：tone 徽章 + 指标即筛选入口 */}
      <section className={`role-home-identity tone-${profile.tone}`} data-testid="role-home-identity">
        <span className="role-home-id-badge" aria-hidden="true">{profile.badge}</span>
        <div className="role-home-id-main">
          <small>{role.viewId} · {login.factory}</small>
          <strong>{role.name} · {role.id}</strong>
          <p>{role.goal} · {role.boundary}</p>
        </div>
        <div className="role-home-id-metrics">
          {profile.metricDefs.map((def) => {
            const value = metricValue(def, role);
            return (
              <button
                key={def.label}
                type="button"
                className="role-home-metric"
                onClick={() => setBucket(bucket === def.label ? null : def.match ?? def.label)}
                title={def.note}
                data-testid={`role-metric-${def.label}`}
              >
                <strong>{value}</strong>
                <small>{def.label}</small>
              </button>
            );
          })}
        </div>
      </section>

      {/* ③ 生产任务与现场报工（视觉稿第一张 surface：入口按钮卡） */}
      <section className="surface role-home-prod" data-testid="role-prod">
        <div className="section-heading">
          <h2>生产任务与现场报工</h2>
          <span>查看生产计划、派工任务和报工环节。</span>
        </div>
        <div className="role-home-choice-grid">
          {productionEntries(role).map((entry) => (
            <div key={entry.name} className="role-home-choice">
              <h3>{entry.name}</h3>
              <p>{entry.note}</p>
              <a href={`#${entry.href}`}>进入 ›</a>
            </div>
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
          {/* ⑤ 待办任务（surface：队列摘要 + 表） */}
          <section className="surface" data-testid="role-tasks">
            <div className="role-home-list-head">
              <h2>待办任务</h2>
              <div className="role-home-list-actions">
                <button type="button" className="button" onClick={() => setBucket(null)}>清筛选</button>
              </div>
            </div>
            <p className="role-home-queue-summary">
              共 {filtered.length} 项待办任务 · 按交期排序 · 办完当前环节回到本页看下一项
            </p>
            {bucket ? (
              <div className="role-home-bucket-chip">
                <span>筛「{bucket}」</span>
                <button type="button" onClick={() => setBucket(null)}>清筛选</button>
              </div>
            ) : null}
            <div className="role-home-table-scroll">
              <table data-testid="role-task-table">
                <thead>
                  <tr>
                    <th>办理任务</th>
                    <th>数量</th>
                    <th>当前状态</th>
                    <th>下一步责任岗</th>
                    <th />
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
            <p className="role-home-task-foot">待办为视觉稿演示数据（roleViews.json 原数据）；真实岗位待办接口上线后自动换真。</p>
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
                    <th />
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
