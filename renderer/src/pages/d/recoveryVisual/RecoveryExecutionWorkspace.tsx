// @ts-nocheck — 视觉稿移植（九十四节）
// 2026-12-10（Q65）：与恢复安排页同一批下线——原页依赖 recoveryExecutionModel 的合成现场
// （员工、机台、材料预留、开始/停工/完工全在本机算）。库里没有恢复任务记录，这里只留真数与步骤说明。
import React from 'react';
import { useRecoveryBacklog } from './useRecoveryBacklog';

const steps = [
  ['1 · 核对本次实际新安排',
   '现场先按受权读取实际新安排，确认哪一条是本任务；查阅不等于接收正式命令。',
   '新实体派工记录 0 组，没有新安排可核。'],
  ['2 · 读本站现场原件',
   '设备当前状态、当日班次、在制数量、模具与材料在机位，都要按现场真实观察读，不拿历史快照顶。',
   '缺：设备状态与班次观察的查询端点；设备台账有 100 台真数据，但没有"当前状态"的时间序列接口。'],
  ['3 · 开始 / 停工 / 完工',
   '每次动作固定原安排、原资源、原发生时刻，返回真实回执；回执未知只查原键，不重发。',
   '缺：开工/停工/完工三张执行记录表都没有实际写入（新实体 0 条），本页不生成回执。'],
  ['4 · 回写报工',
   '报工的件数、工时、报废要同一次事务写入，旧数据不能事后补记。',
   '真数：老库报工 290,635 条、报工行 290,531 条、工时 455,534 行；新实体侧报工记录仍是 0。'],
];

export default function RecoveryExecutionWorkspace() {
  const real = useRecoveryBacklog();
  const n = (v) => Number(v || 0).toLocaleString('zh-CN');
  return <section className="task-journey">
    <header><small>生产现场 / 恢复任务</small><h1>恢复生产任务</h1></header>

    <div className="task-boundary">
      <strong>真实边界（本页只读真数，不办理现场执行）</strong>
      <p>{real.loading ? '正在读取恢复口径…'
        : real.error ? `恢复口径读取失败：${real.error}`
        : `待排余量 ${n(real.remainderOrders)} 单 / ${n(Math.round(real.remainderKg))} kg；欠料（负结存）${n(real.shortage)} 条；新实体派工记录 ${n(real.allocatedGroups)} 组。`}</p>
      <p>没有派工就没有可执行的恢复任务：本页不放任何员工、机台、材料预留或开工结果。</p>
    </div>

    {steps.map(([title, what, gap]) => <section className="surface task-source" key={title}>
      <h2>{title}</h2>
      <p>{what}</p>
      <p className="ui-hint">{gap}</p>
    </section>)}

    <section className="surface task-source">
      <h2>恢复任务与现场占用</h2>
      <p className="ui-hint">列头按设计保留；没有派工就没有可执行任务，所以表里没有数据行（空态是事实，不是占位）。</p>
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
      <h2>为什么现在一步都办不了</h2>
      <p>执行动作要挂在一张真实派工单上。新实体派工记录 0 组，恢复意图与采纳记录也 0 条，所以现场侧没有可开始的对象；先有派工，才有开始/停工/完工与报工回写。</p>
      <p className="ui-hint">要做通这条链，顺序是：恢复意图承接 → 候选求解 → 独立采纳 → 形成派工 → 现场执行 → 报工回写。前四步缺表，最后两步因此无从挂起。</p>
    </section>
  </section>;
}
