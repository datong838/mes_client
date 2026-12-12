// H4/H5 空态回归测试（2026-12-12 H5）
//
// 真库实测：inspection 1 行（LEGACY 锚点）、inspection_result 0 行；
// page/inspectionStandards 也只有 7 个检验项类型、0 条标准。没有一条真检验记录，
// 所以五场景的 collection / attempt / 原观察 / 实际人 / 保管地点都不该预置。
// B 类：入口与办理骨架保留，数据区空态；人名永不合成，假编号不冒充真记录号。
import { describe, expect, it } from 'vitest';
import {
  taskDefinitions, roles, workflow, OBS_FIRST, OBS_RETEST,
  initialInspectionState, currentCase, queueStatus, inspectionReducer,
} from './inspectionModel';

const FAKE = /DEMO-|林工|陈工|周工|王工|留样柜|0\.86|0\.94|OBS-2026/;

function drive(s: any, actions: any[]) {
  return actions.reduce((acc, a) => inspectionReducer(acc, a), s);
}

describe('H5 检验原值：五入口保留、预置数据全空', () => {
  it('5 场景入口 + 5 步工作流 + 3 个岗位视图骨架都在', () => {
    expect(taskDefinitions.map((t) => t.id)).toEqual(['normal', 'missing', 'unknown', 'retest', 'changed']);
    expect(workflow.length).toBe(5);
    expect(roles.map((r) => r.id)).toEqual(['collector', 'measurer', 'reviewer']);
    expect(roles.map((r) => r.name).join(' ')).not.toMatch(/林工|陈工|周工/);
  });

  it('五案例初始状态同源空态：无采样、无尝试、无原观察、无假人/假库位', () => {
    const s = initialInspectionState();
    expect(Object.keys(s.cases).length).toBe(5);
    for (const c of Object.values(s.cases)) {
      expect(c.collection, c.id).toBe(false);
      expect(c.attempt, c.id).toBeNull();
      expect(c.observations, c.id).toEqual([]);
      expect(c.versions, c.id).toEqual([]);
      expect(c.history, c.id).toEqual([]);
      expect(c.draftValue, c.id).toBe('');
      expect(c.choice, c.id).toBe('');
      expect(c.piece.keeper, c.id).toBe('');
      expect(c.piece.location, c.id).toBe('');
      expect(c.piece.retention, c.id).toBe('');
    }
    expect(JSON.stringify(s)).not.toMatch(FAKE);
  });

  it('队列状态不再按案例 id 断言"来源已变化"', () => {
    for (const c of Object.values(initialInspectionState().cases)) {
      expect(queueStatus(c)).not.toContain('来源变化');
    }
  });

  it('所有动作从空态跑一遍都不崩、不生成假编号或虚构人名', () => {
    let s = initialInspectionState();
    for (const type of ['read', 'collect', 'reserve', 'start', 'outcome', 'observe',
                        'submit', 'transfer', 'retention', 'dispose', 'availability',
                        'amend', 'query', 'reconcile', 'cancel']) {
      s = inspectionReducer(s, { type, patch: {} });
      expect(JSON.stringify(s), type).not.toMatch(FAKE);
    }
  });

  it('走通一次办理链也只用操作者填的原值，观察键是语义键', () => {
    const s = initialInspectionState();
    // 自填真实状态（初始为空，不让假采样替人做决定）
    s.cases.normal.piece = {...s.cases.normal.piece, physical: 'available', custody: 'in_storage'};
    const next = drive(s, [
      {type: 'read'},
      {type: 'collect'},
      {type: 'role', id: 'measurer'},
      {type: 'reserve'},
      {type: 'start'},
      {type: 'draft', patch: {draftEffect: 'none', draftOperator: 'confirmed'}},
      {type: 'outcome'},
      {type: 'draft', patch: {draftValue: '1.25'}},
      {type: 'observe'},
      {type: 'draft', patch: {choice: OBS_FIRST, selectionReason: '按真实原记录核对后采用'}},
      {type: 'submit'},
    ]);
    const c = currentCase(next);
    expect(c.observations.length).toBe(1);
    expect(c.observations[0].id).toBe(OBS_FIRST);
    expect(c.observations[0].measurer).toBe('');
    expect(c.observations[0].measuredAt).toBe('');
    expect(c.versions.length).toBe(1);
    expect(JSON.stringify(next)).not.toMatch(FAKE);
    expect(OBS_RETEST).not.toBe(OBS_FIRST);
  });
});
