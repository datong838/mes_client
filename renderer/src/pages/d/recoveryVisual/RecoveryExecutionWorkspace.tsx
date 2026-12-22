// @ts-nocheck — 视觉稿移植（九十四节）
// 2026-12-10（Q65）：与恢复安排页同一批下线——原页依赖 recoveryExecutionModel 的合成现场
// （员工、机台、材料预留、开始/停工/完工全在本机算）。库里没有恢复任务记录，这里只留真数与步骤说明。
import React from 'react';
import { useRecoveryBacklog } from './useRecoveryBacklog';

const steps = [
  ['1 · 核对本次实际新安排',
   '现场先按受权读取实际新安排，确认哪一条是本任务；查阅不等于接收正式命令。',
   '当前尚无新的恢复派工安排可核对。'],
  ['2 · 读本站现场原件',
   '设备当前状态、当日班次、在制数量、模具与材料在机位，都要按现场真实观察读，不拿历史快照顶。',
   '现场状态需按当班实际观察读取；当前暂无对应的查询入口。设备台账现有 100 台，但没有「当前状态」的按时间记录。'],
  ['3 · 开始 / 停工 / 完工',
   '每次动作固定原安排、原资源、原发生时刻，返回真实回执；回执未知只查原键，不重发。',
   '开工、停工、完工记录尚未建立，本页不生成办理结果。'],
  ['4 · 回写报工',
   '报工的件数、工时、报废要同一次事务写入，旧数据不能事后补记。',
   '现有报工记录 290,635 条、报工行 290,531 条、工时 455,534 行；恢复专用报工记录尚未建立。'],
];

export default function RecoveryExecutionWorkspace() {
  const real = useRecoveryBacklog();
  const n = (v) => Number(v || 0).toLocaleString('zh-CN');
  return <section className="task-journey">
    <header><small>生产现场 / 恢复任务</small><h1>恢复执行（现场恢复专项）</h1></header>

    <div className="task-boundary">
      <strong>查看范围（本页只展示现有数据，不办理现场执行）</strong>
      <p>{real.loading ? '正在读取现有数据…'
        : real.error ? `现有数据读取失败：${real.error}`
        : `待排余量 ${n(real.remainderOrders)} 单 / ${n(Math.round(real.remainderKg))} kg；欠料（负结存）${n(real.shortage)} 条；新的恢复派工记录 ${n(real.allocatedGroups)} 组。`}</p>
      <p>没有派工就没有可执行的恢复任务：本页不展示任何员工、机台、材料预留或开工结果。</p>
    </div>

    {steps.map(([title, what, gap]) => <section className="surface task-source" key={title}>
      <h2>{title}</h2>
      <p>{what}</p>
      <p className="ui-hint">{gap}</p>
    </section>)}

    <section className="surface task-source">
      <h2>恢复任务与现场占用</h2>
      <p className="ui-hint">没有派工就没有可执行任务，所以表里暂无数据行。</p>
      <div style={{overflowX: 'auto'}}>
        <table>
          <thead><tr>
            <th>生产任务</th><th>计划数量</th><th>计划时间</th><th>状态</th><th>查看</th>
            <th>本项应占用资源</th><th>计划片</th><th>当前认知</th><th>实际占用</th>
          </tr></thead>
          <tbody>
            <tr><td colSpan={9}>现有数据没有恢复任务与现场占用记录（0 条）。</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section className="surface task-source">
      <h2>办理现场恢复的前提</h2>
      <p>现场执行动作需要挂在一张真实的派工单上；当前尚无新的恢复派工记录，恢复意图与采纳记录也尚未建立，所以现场侧没有可开始的对象。</p>
      <p className="ui-hint">办理顺序是：恢复意图承接 → 候选比较 → 独立采纳 → 形成派工 → 现场执行 → 报工回写。当前前提尚未齐备，本页只展示可核对的余量与欠料底数。</p>
    </section>
  </section>;
}
