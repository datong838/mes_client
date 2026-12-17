// 改进事项空态回归测试（2026-12-12 H3）
//
// 六条预置案例（CASE-P/T/C/X/R/S）下架后，本页按 B 类「骨架留、数据区空态、服务照常调用」：
//   · 事项集合必须是空的（不许再从 fixture 长出案例）；
//   · 15 个办理动作的命令与标签仍在（骨架没被顺手删），但没有对象时一律给明确提示、不崩、不造对象；
//   · 四类批准一律为空（本地摘要签批不是治理原件，不能自己给自己签批）。
// 真库口径：mes_911_ddl_probe 里 improvement_* 九张表 0 行、transport_trip 0 行。
import {describe, it, expect} from 'vitest';
import {APPROVALS, COMMANDS, LABELS, initialState, nextStep, runAction, visibleCase} from './caseModel';
import {CASE_OPTIONS, initialCases} from './caseFixtures';

describe('H3 改进事项：无案例时的空态与骨架', () => {
  it('initialCases() 返空：不再预置任何事项', () => {
    expect(Object.keys(initialCases()).length).toBe(0);
    expect(CASE_OPTIONS.length).toBe(0);
  });

  it('initialState 不再默认选中案例', () => {
    expect(initialState().selected).toBe('');
    expect(Object.keys(initialState().cases).length).toBe(0);
  });

  it('四类批准一律为空（不再用本地摘要给旧案例签批）', () => {
    expect(Object.keys(APPROVALS.publish).length).toBe(0);
    expect(Object.keys(APPROVALS.reopen).length).toBe(0);
    expect(APPROVALS.close).toBeNull();
    expect(APPROVALS.cancel).toBeNull();
  });

  it('15 个办理动作的骨架仍在（命令与标签各 15 条）', () => {
    expect(COMMANDS.length).toBe(15);
    expect(LABELS.length).toBe(15);
  });

  it('15 个动作在无对象时全部给明确提示、不抛异常、不生成对象', () => {
    for (const action of COMMANDS) {
      const s = initialState();
      const next = runAction(s, action, {unknown: false});
      expect(next.message, action).toContain('当前没有选中的改进事项');
      expect(Object.keys(next.cases).length, action).toBe(0);
    }
  });

  it('visibleCase / nextStep 在无对象时如实返回空态', () => {
    expect(visibleCase(initialState())).toBeNull();
    expect(nextStep(undefined)).toContain('现有数据暂无改进事项');
  });
});
