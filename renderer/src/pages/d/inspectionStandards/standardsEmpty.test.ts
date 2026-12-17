// H4 空态回归测试（2026-12-12）
//
// 真库实测：GET page/inspectionStandards → 7 个检验项类型，standards=[]；
// 新库 inspection 1 行（LEGACY 锚点）、inspection_result 0 行 —— 没有一条可编制/发布的真标准。
// 按 B 类处置：4 个 case 入口与办理骨架保留，makeCase 造的 LOCAL-* 草稿、基线计划、人名、
// 方法状态全部改空态；任何"已发布/已开立/来源已变化"都不得从预置数据里冒出来。
import { describe, expect, it } from 'vitest';
import {
  cases, resourceDefinitions, roles, route,
  initialStandardsState, currentStatus, referencePlan, issue, standardsReducer,
} from './standardsModel';

describe('H4 检验标准：四入口保留、预置数据全空', () => {
  it('4 个 case 入口 + 5 个 resource + 办理路线骨架都在', () => {
    expect(cases.map((c) => c.id)).toEqual(['normal', 'missing', 'changed', 'unknown']);
    expect(resourceDefinitions.length).toBe(5);
    expect(route.length).toBe(5);
  });

  it('四案例的 resources 全空：form 空值、draft=null、publications=[]、unknown=null', () => {
    const s = initialStandardsState();
    expect(Object.keys(s.cases).length).toBe(4);
    for (const c of Object.values(s.cases)) {
      expect(c.unknown, c.id).toBeNull();
      expect(c.history, c.id).toEqual([]);
      expect(c.methodStatus, c.id).toBe('');
      expect(c.methodControlVersion, c.id).toBe('');
      for (const r of Object.values(c.resources)) {
        expect(r.draft, c.id).toBeNull();
        expect(r.publications, c.id).toEqual([]);
        for (const [k, v] of Object.entries(r.form)) {
          if (typeof v === 'boolean') continue;
          expect(v, `${c.id}/${k}`).toBe('');
        }
      }
    }
  });

  it('初始状态里没有本机假编号、没有虚构人名', () => {
    const dump = JSON.stringify(initialStandardsState());
    expect(dump).not.toContain('LOCAL-');
    expect(dump).not.toMatch(/林工|周工|陈工/);
    expect(roles.map((r) => r.name).join(' ')).not.toMatch(/林工|周工|陈工/);
  });

  it('状态不按 case id 宣称"来源已变化 / 缺证据 / 已发布"', () => {
    for (const c of Object.values(initialStandardsState().cases)) {
      expect(String(currentStatus(c))).toContain('现有数据没有已发布标准');
    }
  });

  it('referencePlan 没有真发布就返 null；选 baseline 也造不出 LOCAL-PLAN-v3', () => {
    const c = initialStandardsState().cases.normal;
    expect(referencePlan(c)).toBeNull();
    c.resources.inspection.form.plan = 'baseline';
    expect(referencePlan(c)).toBeNull();
  });

  it('无草稿时 publish / revise 都被阻断，且提示不引用假 PLAN-v3', () => {
    const s = initialStandardsState();
    const c = s.cases.normal;
    expect(issue(c, 'plan', 'revise')).toContain('先登记本草稿');
    expect(issue(c, 'plan', 'publish')).toBeTruthy();
    expect(issue(c, 'plan', 'publish')).not.toContain('LOCAL-');
  });

  it('四个入口都可选，切换中不生成任何草稿或正式结果', () => {
    let s = initialStandardsState();
    for (const x of cases) {
      s = standardsReducer(s, { type: 'select', id: x.id });
      expect(s.selected).toBe(x.id);
      expect(s.cases[x.id].resources.plan.publications).toEqual([]);
      expect(s.cases[x.id].resources.inspection.draft).toBeNull();
    }
  });
});
