/**
 * roleHome.dev.test.tsx —— N01 SAL-01 我的工作（node 环境 renderToStaticMarkup，无 DOM）
 *
 * 覆盖：
 *   ① 默认渲染：岗位标题、节点条（当前高亮 + 下游只读跳转）、待办空态（来源计数 0 + 去来源页）；
 *   ② 节点条高亮与只读链接（跨域入口页：当前「我的工作」，下游 SAL-01 / SAL-02）；
 *   ③ 无禁词、无样张残留；抽屉默认隐藏，打开时为只读「口径与来源」并写清真实端点与边界；
 *   ④ 真实请求路径（源码实查：role-workbench-summary / my-work / dispatch/candidates / create / done）；
 *   ⑤ 来源计数与链接取自 my-work 派生视图（有数据用真数，无数据如实 0，不编）；
 *   ⑥ 登录岗位无对应角色视图时如实说明，不借用别的岗位视图。
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  login: {
    person: '刘海峰',
    factory: '旭德铝制品',
    role: 'ROLE-06',
    roleName: '计划员',
    employeeCode: '140101001',
  } as Record<string, unknown>,
}));

vi.mock('../../../lib/loginSession.js', () => ({
  readLogin: () => state.login,
  writeLogin: () => {},
  staff: [],
  loadRoster: async () => [],
  subscribeRoster: () => () => {},
}));

vi.mock('../../../lib/liveClient.js', () => ({
  liveClient: {
    get: vi.fn(async () => ({})),
    post: vi.fn(async () => ({})),
  },
}));

import RoleHome, {
  ROLE_HOME_NODE_STEPS,
  ROLE_HOME_STEPPER_GOAL,
  RoleHomeDrawer,
  todoSourceView,
} from './roleHome';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'roleHome.tsx'), 'utf-8');
const CSS = readFileSync(join(HERE, 'roleTaskHome.css'), 'utf-8');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock'];

const realLogin = { ...state.login };
afterEach(() => {
  state.login = { ...realLogin };
});

describe('N01 · SAL-01 我的工作', () => {
  it('默认渲染：岗位工作台标题、待办空态带来源计数（派工/协同/审批各 0）与去来源页入口', () => {
    const html = renderToStaticMarkup(<RoleHome />);
    expect(html).toContain('data-testid="role-home"');
    expect(html).toContain('岗位工作台');
    expect(html).toContain('<h1>我的工作</h1>');
    expect(html).toContain('计划员');
    // 待办表仍是真端点空态：不编造待办行
    expect(html).toContain('data-testid="role-task-table"');
    expect(html).toContain('data-testid="role-home-task-empty"');
    expect(html).toContain('本岗暂无待办');
    expect(html).toContain('来源计数：派工 0 · 协同 0 · 审批 0');
    // 去来源页
    expect(html).toContain('href="#/page/dispatch-read"');
    expect(html).toContain('href="#/page/collaboration"');
    expect(html).toContain('href="#/page/approval-center"');
    // 抽屉默认隐藏
    expect(html).not.toContain('data-testid="role-home-drawer"');
  });

  it('顶部节点条：当前高亮「我的工作」，下游只读跳转（SAL-01 / SAL-02）', () => {
    const html = renderToStaticMarkup(<RoleHome />);
    expect(ROLE_HOME_NODE_STEPS.map((s) => s.state)).toEqual(['current', 'todo', 'todo']);
    expect(ROLE_HOME_NODE_STEPS[0].route).toBe('/workbench');
    expect(ROLE_HOME_STEPPER_GOAL).toContain('客户与需求');
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('当前节点 1/3');
    expect(html).toContain('data-role="current"');
    // 下游只读跳转（next）
    expect(html).toContain('href="#/page/customer-demand"');
    expect(html).toContain('data-role="next"');
    expect(html).toContain('只读跳转');
    // 只读定位：不产生办理表单
    expect(html).toContain('不办理单据');
  });

  it('无禁词、无样张残留；紧凑基线与来源抽屉样式已入样式表', () => {
    const html = renderToStaticMarkup(<RoleHome />);
    for (const w of BANNED) expect(html.includes(w), `页面出现禁词「${w}」`).toBe(false);
    expect(html).toContain('role-home-compact');
    // 空数据说明为什么 + 去哪
    expect(html).toContain('待办来自派工单、跨岗协同任务与待审批');
    expect(html).toContain('去来源页');
    // 紧凑基线（12px / 行高 1.45 / 密集表 28–32 / 抽屉）
    expect(CSS).toContain('.role-home.role-home-compact{');
    expect(CSS).toContain('font-size:12px;line-height:1.45');
    expect(CSS).toContain('.role-home-drawer-list');
  });

  it('真实请求路径：页面仍调用真端点（summary / my-work / candidates / create / done）', () => {
    for (const ep of [
      '/api/tnet/',
      'page/role-workbench-summary',
      'page/my-work',
      'page/dispatch/candidates',
      'page/dispatch/create',
      'page/dispatch/done',
    ]) {
      expect(SRC.includes(ep), `roleHome.tsx 缺少真实端点 ${ep}`).toBe(true);
    }
    expect(SRC).toContain("liveClient\n      .get<RoleWorkbench>('page/role-workbench-summary'");
    expect(SRC).toContain("liveClient.get<MyWorkPayload>('page/my-work'");
    expect(SRC).toContain("liveClient.get<{ rows: typeof candidates }>('page/dispatch/candidates'");
  });

  it('来源计数与链接取自 my-work 派生视图；无数据如实 0', () => {
    const empty = todoSourceView(null);
    expect(empty.counts).toEqual({ dispatch: 0, collaboration: 0, approval: 0 });
    expect(empty.sources.map((s) => s.key)).toEqual(['dispatch', 'collaboration', 'approval']);
    expect(empty.sources.map((s) => s.href)).toEqual(['#/page/dispatch-read', '#/page/collaboration', '#/page/approval-center']);

    const withData = todoSourceView({
      derivedViews: {
        myTodo: {
          view: 'my-todo', asOf: '2026-12-17T04:38:52.979Z', employee: { id: 'e1', code: '140101001', name: '刘海峰' },
          positions: ['计划员'], items: [], total: 2, limit: 20, offset: 0, truncated: false,
          byStatus: { pending: 1, in_progress: 1, blocked: 0 },
          sourceCounts: { dispatch: 2, collaboration: 0, approval: 1 },
          sources: [
            { key: 'dispatch', label: '派工单', count: 2, href: '#/page/dispatch-read' },
            { key: 'collaboration', label: '协同任务', count: 0, href: '#/page/collaboration' },
            { key: 'approval', label: '待审批', count: 1, href: '#/page/approval-center' },
          ],
          note: '待办=任务本体视图（不建待办表）',
        },
      },
    } as never);
    expect(withData.counts).toEqual({ dispatch: 2, collaboration: 0, approval: 1 });
    expect(withData.sources[0].count).toBe(2);
  });

  it('「口径与来源」抽屉：只读说明来源计数、真实端点与边界（不设时限默认值）', () => {
    const drawer = renderToStaticMarkup(
      <RoleHomeDrawer
        roleName="计划员"
        roleId="ROLE-06"
        goal="需求 → 可执行任务"
        preparation="看齐套与排程"
        boundary="不越过现场放行"
        positionSummary="本角色族真实岗位 2 个 / 在岗 0 人"
        counts={{ dispatch: 0, collaboration: 0, approval: 0 }}
        sources={todoSourceView(null).sources}
        onClose={() => {}}
      />,
    );
    expect(drawer).toContain('aria-label="口径与来源"');
    expect(drawer).toContain('data-testid="role-home-drawer-counts"');
    expect(drawer).toContain('派工 <strong>0</strong>');
    expect(drawer).toContain('GET /api/tnet/page/role-workbench-summary?role=ROLE-06');
    expect(drawer).toContain('GET /api/tnet/page/my-work');
    expect(drawer).toContain('POST /api/tnet/page/dispatch/create');
    expect(drawer).toContain('时限 / 优先级无真源，不设默认值');
    expect(drawer).toContain('href="#/page/dispatch-read"');
    for (const w of BANNED) expect(drawer.includes(w), `抽屉出现禁词「${w}」`).toBe(false);
  });

  it('登录岗位无对应角色视图时如实说明，不借用别人视图', () => {
    state.login = { person: '刘海峰', factory: '旭德铝制品', role: '', roleName: '', employeeCode: '140101001' };
    const html = renderToStaticMarkup(<RoleHome />);
    expect(html).toContain('本岗位无对应角色视图');
    expect(html).toContain('没有对应视图');
    expect(html).toContain('data-node-stepper');
    expect(html).not.toContain('data-testid="role-tasks"');
  });
});
