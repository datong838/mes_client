// 改进事项页回归测试（2026-12-12 F5 立，H3 改为自建案例）
//
// 背景一（F5）：ACTORS 原来用一批「ROLE-」前缀的虚构工号（协调/负责人/验证岗各一个），
// 这些假工号被写进 assignments.employee / results.performer / verifications.employee，
// 让"本人接受 / 本人提交 / 独立验证"看起来能跑通。真库核查（position 80 条无「改进/验证」岗，
// ROLE-25 与 ROLE-11 映射岗在职 0 人）后按卡定「取不到的岗位保留岗位名、不造人」，
// employee 一律留空。本测试钉住三件事：
//   ① 不许再把假工号写回去；② 空身份不能被当成"本人"（旧 find(a=>a.employee===e) 会命中首个键）；
//   ③ 依赖"本人"的动作在没有实际任命时如实阻断，不靠假身份跑通。
// 背景二（H3）：六条预置案例（CASE-P/T/C/X/R/S）全部下架，initialCases() 返空。
// 所以本测试**不再吃 fixture 里的案例**，改用 newCase() 自建最小结构 —— 哪天 fixture 又偷偷
// 长回案例，这里不会因此变绿，反而 caseModelEmpty.test.ts 会先红。
import {describe, it, expect} from 'vitest';
import {runAction, initialState, clone} from './caseModel';
import {ACTORS, DUE, newCase, PLAN_BODY} from './caseFixtures';

function selfCase(id: string, extra: Record<string, unknown> = {}) {
  return {...newCase(id, id + ' · 自建回归案例'), ...extra};
}

const SELF_PLAN = {
  id: 'PLAN-SELF-1',
  cycle: 1,
  body: clone(PLAN_BODY),
  measures: [
    {id: 'M-SELF-1', clientKey: 'M1', mandatory: true, mode: 'domain_result',
     description: '自建措施：关联既有车次关闭原结果', target: 'SUBJECT-ORIGIN-TRIP',
     profile: 'IMP-DOM-01', dueAt: ''},
  ],
};

// cases 在 caseModel 里是 {} 字面量（由 @ts-nocheck 挡着），测试文件不能靠它推类型，
// 这里显式当字典用，只影响测试自己的类型检查，不改运行时。
type CaseMap = Record<string, any>;
function withCase(id: string, extra: Record<string, unknown> = {}) {
  const s = initialState();
  (s.cases as CaseMap)[id] = selfCase(id, extra);
  s.selected = id;
  return s;
}

describe('F5 改进事项：岗位主数据无实际任命时如实阻断', () => {
  it('ACTORS 所有岗位都没有绑定员工（不造人）', () => {
    for (const [key, a] of Object.entries(ACTORS)) {
      expect(a.employee, key).toBe('');
    }
  });

  it('DUE 初值已清空，由用户填', () => {
    expect(DUE).toBe('');
  });

  it('提出责任邀约：没有实际任命人员 → 报错而不是用假工号跑通', () => {
    const s = withCase('SELF-T', {plans: [SELF_PLAN]});
    const next = runAction(s, 'offerResponsibility', {unknown: false});
    expect(next.message).toContain('岗位主数据没有该岗位的实际任命人员');
    expect((next.cases as CaseMap)['SELF-T'].assignments.length).toBe(0);
  });

  it('本人接受邀约：空身份不能代本人接责', () => {
    const s = withCase('SELF-T', {plans: [SELF_PLAN]});
    const next = runAction(s, 'acceptResponsibility', {unknown: false});
    expect(next.message).toContain('当前身份未绑定实际员工');
  });

  it('独立验证：空身份不出结论', () => {
    const s = withCase('SELF-C', {state: 'awaiting_verification'});
    s.actor = 'verifier';
    const next = runAction(s, 'verify', {unknown: false});
    expect(next.message).toContain('当前身份未绑定实际员工');
  });

  it('措施提交：有 accepted 责任但员工为空 → 仍不放行（旧逻辑 空===空 会放行）', () => {
    const s = clone(withCase('SELF-C', {
      state: 'active',
      plans: [SELF_PLAN],
      plan: 'PLAN-SELF-1',
      assignments: [{id: 'A-SELF-1', plan: 'PLAN-SELF-1', employee: '', status: 'accepted'}],
      assignment: 'A-SELF-1',
    }));
    s.actor = 'owner';
    const next = runAction(s, 'submitMeasureResult', {unknown: false});
    expect(next.message).toContain('未绑定员工身份时不代填');
  });
});
