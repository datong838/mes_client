import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PeopleQualificationsWorkspace, { PQ_TABS } from './PeopleQualificationsWorkspace';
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

describe('P02 · HR-01 任职与资格（4 段页签与口径业务化，R35 甲档）', () => {
  it('页签常量：4 段带序号与括注，默认第 ① 段，括注无开发口径', () => {
    expect(PQ_TABS).toHaveLength(4);
    expect(PQ_TABS.map((t) => t.label)).toEqual(['① 维护任职与资格', '② 合同', '③ 资格认证', '④ 员工档案']);
    expect(PQ_TABS.map((t) => t.view)).toEqual(['flow', 'renewal', 'qualification', 'employee']);
    expect(PQ_TABS[0].note).toContain('4,030');
    expect(PQ_TABS[0].note).toContain('1,039');
    expect(PQ_TABS[0].note).toContain('115');
    expect(PQ_TABS[2].note).toContain('暂无认证记录');
    expect(PQ_TABS[2].note).toContain('作业资格 0 条');
    expect(PQ_TABS[3].note).toContain('岗位 81');
    expect(PQ_TABS[3].note).toContain('部门 46');
    for (const t of PQ_TABS) {
      expect(t.note).not.toMatch(/新库|老库|真口径|占位|未真实计算|HR-0|LEGACY/);
    }
  });

  it('首屏渲染 4 个页签按钮（role=tab + aria-selected 默认 ①），不再渲染子链路节点条', () => {
    const html = renderToStaticMarkup(<PeopleQualificationsWorkspace />);
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    const tabs = html.match(/<button[^>]*role="tab"/g) ?? [];
    expect(tabs).toHaveLength(4);
    const sel = html.match(/<button[^>]*aria-selected="true"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/);
    expect(sel?.[1]).toBe('① 维护任职与资格');
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('接收客户需求');
    expect(html).toContain('本页核对人员任职、合同与资格档案的真实底数');
  });

  it('四段页签各自落到真实内容区（view 切换接线，不强制顺序）', () => {
    expect(ENTRY_SRC).toContain('open(tab.view)');
    expect(ENTRY_SRC).toContain("aria-label=\"本页办理步骤\"");
    // 页签 view 与现有内容面板一一对应
    for (const marker of ["view==='flow'", 'view===\'flow\'?<><PeopleFlowPanel', "view.startsWith('renewal')?<RenewalCasePanel", "view==='qualification'?<QualificationCasePanel", "view.startsWith('employee')?<EmployeeArchiveCasePanel"]) {
      expect(ENTRY_SRC).toContain(marker);
    }
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('PQ_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('PQ_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('PQ_STEPPER_HINT');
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
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含 4 页签与核对区（SSR 首屏），不再含节点条', () => {
    const html = renderToStaticMarkup(React.createElement(PeopleQualificationsWorkspace));
    expect(html).toContain('people-reality-review');
    expect(html).toContain('role="tablist"');
    expect(html).not.toContain('node-stepper');
  });
});
