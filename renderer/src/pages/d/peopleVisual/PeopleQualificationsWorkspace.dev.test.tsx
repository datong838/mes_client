import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PeopleQualificationsWorkspace, { PQ_NODE_STEPS, PQ_STEPPER_GOAL } from './PeopleQualificationsWorkspace';
import PeopleRealityReview from './PeopleRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('PeopleQualificationsWorkspace.tsx');
const REVIEW_SRC = readSource('PeopleRealityReview.tsx');
const CSS_SRC = readSource('people.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N49 HR-01 任职与资格（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(PQ_NODE_STEPS.length).toBe(4);
    expect(PQ_NODE_STEPS[0].state).toBe('current');
    expect(PQ_NODE_STEPS.map((s) => s.label)).toEqual(['维护任职与资格', '合同', '资格认证', '员工档案']);
    expect(PQ_STEPPER_GOAL).toContain('任职与资格');
  });

  it('入口已挂 NodeStepper 与 PeopleRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={PQ_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<PeopleRealityReview />');
    expect(ENTRY_SRC).toContain("from './PeopleRealityReview'");
  });

  it('核对面板存在，声明只读核对与 testid', () => {
    expect(REVIEW_SRC).toContain('data-testid="people-reality-review"');
    expect(REVIEW_SRC).toContain('人员任职与资格当前记录（只读查看）');
    expect(REVIEW_SRC).toContain('只读核对');
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('面板只接 people-reality 只读端点（无写请求）', () => {
    expect(REVIEW_SRC).toContain('/api/tnet/page/people-reality');
    expect(REVIEW_SRC).not.toMatch(/method:\s*['"]POST|put|del|patch/i);
  });

  it('面板覆盖 12 项真口径字段', () => {
    for (const label of ['员工', '在册员工', '非在册', '任职', '合同', '合同续签', '作业资格', '岗位', '部门', '工资草算', '工资行', '工时记录']) {
      expect(REVIEW_SRC).toContain(label);
    }
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.pq-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(PeopleQualificationsWorkspace));
    expect(html).toContain('people-reality-review');
    expect(html).toContain('node-stepper');
  });
});
