import React, { useMemo, useState } from 'react';
import { readLogin, writeLogin, staffByRole, type LoginState } from '../../../lib/loginSession.js';
import { roleProfiles } from './roleProfiles.js';
import roleViews from './roleViews.json';
import './roleTaskHome.css';

/**
 * RoleHome —— 岗位工作台「我的工作」（2026-12-06 视觉稿对齐七十四节）。
 *
 * 移植自视觉稿 domains/roleTaskHome/RoleTaskHome.jsx 的核心形态：
 *   - 岗位身份卡（role-home-identity）：徽章色 tone + 岗位名 + goal + 本岗指标（数字即筛选入口）
 *   - 岗位切换下拉（12 主岗位）：切岗位 = 切换登录人（视觉稿口径：人跟岗位走）
 *   - 待办清单表：title/单号/数量/状态/下一岗（数据取自 roleViews.json 视觉稿样例）
 *   - 每岗 pages 入口（专业工作区直达）
 *
 * 与视觉稿的差异（诚实声明）：视觉稿的待办是演示样例数据（SC-2026-041 等），
 * 这里同样使用 roleViews.json 原数据——真实待办数据等后端岗位待办接口上线后替换。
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

/** 视觉稿的 hash 路由映射到业务页路由（#production → /production/...）。 */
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

function metricValue(def: { dimension: string; match?: string }, role: RoleEntry): number {
  if (def.dimension === 'total') return role.tasks.length;
  if (def.dimension === 'kind') return role.tasks.filter((t) => t.kind === def.match).length;
  if (def.dimension === 'stage') return role.tasks.filter((t) => (t.stage ?? '').includes(def.match ?? '')).length;
  return role.tasks.length;
}

export function RoleHome(): React.ReactElement {
  const [login, setLogin] = useState<LoginState>(() => readLogin());
  const [bucket, setBucket] = useState<string | null>(null);

  const role = useMemo(
    () => roles.find((r) => r.id === login.role) ?? roles.find((r) => r.id === 'ROLE-06') ?? roles[0],
    [login.role],
  );
  const profile = roleProfiles[role.id as keyof typeof roleProfiles] ?? {
    tone: 'plan', badge: '岗', tagline: role.goal, metricDefs: [], entryNote: '',
  };

  const filtered = bucket
    ? role.tasks.filter((t) => (bucket.includes('：') ? `${t.kind ?? ''}/${t.stage ?? ''}`.includes(bucket.split('：')[0]) : true))
    : role.tasks;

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
      <header className="role-home-heading">
        <div className="role-home-goal">
          <p className="role-home-kicker">岗位工作台</p>
          <h1>我的工作</h1>
          <label>
            <span>当前岗位（切换人员与视图）</span>
            <select
              value={role.id}
              onChange={(e) => switchRole(e.target.value)}
              aria-label="切换岗位"
              data-testid="role-select"
            >
              {roles.map((r) => {
                const holder = staffByRole(r.id);
                return (
                  <option key={r.id} value={r.id}>
                    {holder ? `${r.name} · ${holder.name}` : r.name}
                  </option>
                );
              })}
            </select>
            <small>演示口径：岗位切换同时切换顶栏登录人（{login.factory}）。</small>
          </label>
        </div>
      </header>

      {/* 岗位身份条（视觉稿 J 波：tone 色徽章 + goal + 指标即筛选入口） */}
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
                onClick={() => setBucket(bucket === def.label ? null : def.label)}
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

      {bucket ? (
        <div className="role-home-bucket-chip">
          <span>筛「{bucket}」· {filtered.length} 项</span>
          <button type="button" onClick={() => setBucket(null)}>清筛选</button>
        </div>
      ) : null}

      {/* 待办清单：视觉稿样例数据（真实待办接口上线后替换数据源） */}
      <div className="role-home-table-scroll">
        <table data-testid="role-task-table">
          <thead>
            <tr>
              <th>事项</th>
              <th>单号</th>
              <th>数量</th>
              <th>状态</th>
              <th>下一岗</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={`${t.document}-${t.title}`}>
                <td data-label="事项">{t.title}<small>{t.kind ?? ''} · {t.stage ?? ''}</small></td>
                <td data-label="单号">{t.document}</td>
                <td data-label="数量">{t.quantity ?? '—'}</td>
                <td data-label="状态"><span className="role-home-state">{t.status}</span></td>
                <td data-label="下一岗">{t.nextRole}</td>
                <td className="role-home-row-action"><a className="link" href={`#${routeOf(t.href)}`}>进入办理</a></td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="role-home-empty"><p>该筛选下暂无待办。指标数字可点，点错了点「清筛选」。</p></td></tr>
            ) : null}
          </tbody>
        </table>
        <p className="role-home-source-note">待办为视觉稿演示数据（同 roleViews.json）；生产数据接入岗位待办接口后此处自动换真。</p>
      </div>

      {/* 本岗专业工作区入口 */}
      <section className="role-home-catalog">
        <header>
          <h2>本岗工作区</h2>
          <small>按 {role.name} 的办理动线组织</small>
        </header>
        <div className="role-home-choice-grid">
          {role.pages.map((p) => (
            <div key={p.href} className="role-home-choice">
              <h3>{p.name}</h3>
              <p>{role.preparation}</p>
              <a href={`#${routeOf(p.href)}`}>进入 ›</a>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}

export default RoleHome;
