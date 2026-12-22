// @ts-nocheck — 视觉稿移植（九十四节）
// 2026-12-10（Q65）：这页原来是「把本次 5 支排成 3 支与 2 支」的合成沙盒：
// 一份 153 行的计划模型（机台/模具/员工/库存余额全是本地常量）＋一份写死 status=approved 的独立审核原件。
// 库里没有任何恢复/重排动作记录，那份「审核原件」等于页面自己给自己发批文。
// 现在只留真实边界 + 四步说明，不办理。
import React from 'react';
import { useRecoveryBacklog } from './useRecoveryBacklog';

const steps = [
  ['1 · 冻结本次真实输入',
   '要冻结的是新意图、原关闭全时间谱系、工序当前版本，以及完整资源／材料／客户用途。冻结不增加已用量。',
   '冻结输入需先核恢复意图、资源日历、材料可用量、客户用途；当前这些来源尚未接入，本页不提供冻结操作。'],
  ['2 · 比较本次新候选',
   '同一快照 + 固定求解种子，保每个候选的恢复来源、资源片和材料量；可行不等于正式承诺。',
   '候选比较需先有求解依据；当前尚未提供，本页不自行生成候选。'],
  ['3 · 独立审核后一次采纳',
   '改日期、原因、来源、候选或依赖，都必须重新审查；重新准备不会生成审核。',
   '审核与采纳记录尚未建立，本页不借用历史占位。'],
  ['4 · 读取本次实际新安排',
   '派工接力岗按受权读取实际新安排；查阅不是接收正式命令，也不是开工。',
   '当前尚无新的恢复派工安排可读。'],
];

export default function RecoveryPlanningWorkspace() {
  const real = useRecoveryBacklog();
  const n = (v) => Number(v || 0).toLocaleString('zh-CN');
  return <section className="task-journey">
    <header><small>生产计划 / 余量重新排程</small><h1>恢复排程（余量重排专项）</h1></header>

    <div className="task-boundary">
      <strong>查看范围（本页只展示现有数据，不办理恢复）</strong>
      <p>{real.loading ? '正在读取现有数据…'
        : real.error ? `现有数据读取失败：${real.error}`
        : `待排余量 ${n(real.remainderOrders)} 单 / ${n(Math.round(real.remainderKg))} kg；欠料（负结存）${n(real.shortage)} 条；新的恢复派工记录 ${n(real.allocatedGroups)} 组。`}</p>
      <p>恢复与重排动作目前为 0 次：没有恢复意图、没有采纳记录、没有新派工。本页不展示任何「已经排成 3＋2」的结果。</p>
    </div>

    {steps.map(([title, what, gap]) => <section className="surface task-source" key={title}>
      <h2>{title}</h2>
      <p>{what}</p>
      <p className="ui-hint">{gap}</p>
    </section>)}

    <section className="surface task-source">
      <h2>恢复安排明细</h2>
      <p className="ui-hint">恢复意图、候选、独立审核与采纳都还没有记录，所以表里暂无数据行。</p>
      <div style={{overflowX: 'auto'}}>
        <table>
          <thead><tr>
            <th>生产任务</th><th>计划数量</th><th>计划时段</th><th>状态</th>
            <th>候选分量</th><th>主量</th><th>次日时段</th><th>材料需求</th>
            <th>来源</th><th>本次实际新安排</th><th>未来预约</th><th>现场</th>
          </tr></thead>
          <tbody>
            <tr><td colSpan={12}>现有数据没有恢复安排记录（0 条）。</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section className="surface task-source">
      <h2>办理恢复排程的前提</h2>
      <p>要办理恢复排程，需先具备恢复意图承接与原始关闭谱系、资源与材料可用量、候选依据、独立审核与采纳记录；当前这些前提尚未齐备，本页只展示可核对的余量与欠料底数。</p>
      <p className="ui-hint">前提齐备前，恢复排程只能基于现有数据（待排余量、欠料、在制）在系统外人工核对，系统内不记录、不宣称结果。</p>
    </section>
  </section>;
}
