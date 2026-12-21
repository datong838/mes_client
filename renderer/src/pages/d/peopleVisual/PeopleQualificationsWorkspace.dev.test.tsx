import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PeopleQualificationsWorkspace, { PQ_TABS, pqTabNotes } from './PeopleQualificationsWorkspace';
import PeopleRealityReview from './PeopleRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('PeopleQualificationsWorkspace.tsx');
const REVIEW_SRC = readSource('PeopleRealityReview.tsx');
const CSS_SRC = readSource('people.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];
const PANELS = [
  'PeopleFlowPanel.tsx',
  'AssignmentCasePanel.tsx',
  'EmployeeArchiveCasePanel.tsx',
  'MembershipCasePanel.tsx',
  'OrganizationCasePanel.tsx',
  'QualificationCasePanel.tsx',
  'RenewalCasePanel.tsx',
];

const SAMPLE = { employees: 4030, employeesActive: 456, assignments: 1042, contracts: 115, contractRenewals: 0, operatorQualifications: 0, positions: 82, departments: 46 };

describe('P02 · HR-01 任职与资格（7 项人事任务单排页签与口径业务化，第二十四轮）', () => {
  it('页签常量：7 项任务一一对应 7 个工作面，括注由现有记录派生且无开发口径', () => {
    expect(PQ_TABS).toHaveLength(7);
    expect(PQ_TABS.map((t) => t.label)).toEqual([
      '① 人事待办与交接',
      '② 员工档案',
      '③ 部门与班组',
      '④ 任职变更',
      '⑤ 合同续签',
      '⑥ 资格认证',
      '⑦ 资源成员',
    ]);
    expect(PQ_TABS.map((t) => t.view)).toEqual(['flow', 'employee', 'organization', 'existing', 'renewal', 'qualification', 'membership']);
    const notes = pqTabNotes(SAMPLE);
    expect(notes.flow).toContain('4,030');
    expect(notes.flow).toContain('456');
    expect(notes.flow).toContain('1,042');
    expect(notes.flow).toContain('115');
    expect(notes.employee).toContain('岗位 82');
    expect(notes.employee).toContain('部门 46');
    expect(notes.renewal).toContain('合同 115 份');
    expect(notes.renewal).toContain('续签 0 条');
    expect(notes.qualification).toContain('作业资格 0 条');
    expect(pqTabNotes(null)).toEqual({});
    for (const v of Object.values(notes)) {
      expect(String(v)).not.toMatch(/新库|老库|真口径|占位|未真实计算|HR-0|LEGACY/);
    }
  });

  it('首屏只渲染一排 7 个页签（role=tab + aria-selected 默认 ①），第二排旧任务导航已删除', () => {
    const html = renderToStaticMarkup(<PeopleQualificationsWorkspace />);
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    const tabs = html.match(/<button[^>]*role="tab"/g) ?? [];
    expect(tabs).toHaveLength(7);
    const sel = html.match(/<button[^>]*aria-selected="true"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/);
    expect(sel?.[1]).toBe('① 人事待办与交接');
    expect(html).not.toContain('people-task-nav');
    expect(html).not.toContain('aria-label="人事岗位任务"');
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('本页办理动作');
    expect(html).toContain('本页办理人事待办、档案、部门班组、任职、合同、资格与资源成员');
    expect(html).toContain('#/page/payroll-calculation');
    expect(html).toContain('下一环节：工资与提成草算');
  });

  it('7 项页签各自落到真实内容区（view 切换接线，不强制顺序；部门班组与资源成员也有选中态）', () => {
    expect(ENTRY_SRC).toContain('open(tab.view)');
    expect(ENTRY_SRC).toContain('aria-label="本页办理步骤"');
    expect(ENTRY_SRC).toContain('PQ_TABS.some(t=>t.view===selected)');
    expect(ENTRY_SRC).not.toContain('people-task-nav');
    for (const marker of ["view==='flow'", 'view===\'flow\'?<><PeopleFlowPanel', "view.startsWith('renewal')?<RenewalCasePanel", "view==='qualification'?<QualificationCasePanel", "view.startsWith('employee')?<EmployeeArchiveCasePanel", "view==='organization'?<OrganizationCaseWorkspace", "view==='membership'?<MembershipCasePanel"]) {
      expect(ENTRY_SRC).toContain(marker);
    }
    expect(ENTRY_SRC).toContain('pq-exception-fold');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
  });

  it('承接：所选员工可带工资单参数去工资发布与清偿，且支持 ?employee= 选回该员工', () => {
    expect(ENTRY_SRC).toContain('#/page/payroll-settlement?employee=');
    expect(ENTRY_SRC).toContain('readEmployeeIntent');
    expect(ENTRY_SRC).toContain('hashchange');
    expect(ENTRY_SRC).toContain('查看该员工工资单');
    expect(ENTRY_SRC).not.toContain('所选员工不自动带入办理任务');
  });

  it('口径业务化：正文与面板 eyebrow 无 新库/真口径/未真实计算/HR-01 前缀；迁移占位改业务说法', () => {
    expect(ENTRY_SRC).not.toMatch(/新库|真口径|未真实计算/);
    expect(ENTRY_SRC).not.toContain('迁移占位');
    expect(ENTRY_SRC).toContain('原档案未填');
    for (const name of PANELS) {
      expect(readSource(name)).not.toContain('HR-01 · ');
    }
    const html = renderToStaticMarkup(<PeopleQualificationsWorkspace />);
    expect(html).not.toContain('新库');
    expect(html).not.toContain('未真实计算');
    expect(html).not.toContain('HR-01');
  });

  it('核对面板存在，声明只读核对与 testid', () => {
    expect(REVIEW_SRC).toContain('data-testid="people-reality-review"');
    expect(REVIEW_SRC).toContain('人员任职与资格当前记录（只读查看）');
    expect(REVIEW_SRC).toContain('只读核对');
    expect(REVIEW_SRC).toContain(".replace(/尚未真实计算过/g, '尚未核算过')");
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('面板只接 people-reality 只读端点（无写请求）', () => {
    expect(REVIEW_SRC).toContain('/api/tnet/page/people-reality');
    expect(REVIEW_SRC).not.toMatch(/method:\s*['"]POST|put|del|patch/i);
  });

  it('面板覆盖 12 项真数格（员工/在册/非在册/任职/合同/续签/作业资格/岗位/部门/工资草算/工资行/工时）', () => {
    for (const label of ['员工', '在册员工', '非在册', '任职', '合同', '合同续签', '作业资格', '岗位', '部门', '工资草算', '工资行', '工时记录']) {
      expect(REVIEW_SRC).toContain(label);
    }
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.pq-reality-review');
    expect(CSS_SRC).toContain('.pq-exception-fold');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含页签与核对区（SSR 首屏），不再含节点条', () => {
    const html = renderToStaticMarkup(React.createElement(PeopleQualificationsWorkspace));
    expect(html).toContain('people-reality-review');
    expect(html).toContain('role="tablist"');
    expect(html).not.toContain('node-stepper');
  });
});
