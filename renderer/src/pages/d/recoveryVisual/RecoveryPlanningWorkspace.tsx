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
   '缺：恢复意图、资源日历、材料可用量、客户用途这四个来源的查询端点，本页拿不到，所以不显冻结按钮。'],
  ['2 · 比较本次新候选',
   '同一快照 + 固定求解种子，保每个候选的恢复来源、资源片和材料量；可行不等于正式承诺。',
   '缺：候选求解服务（本系统没有排产求解器接入），页面不能自己算一份候选出来。'],
  ['3 · 独立审核后一次采纳',
   '改日期、原因、来源、候选或依赖，都必须重新审查；重新准备不会生成审核。',
   '缺：独立审核与采纳两张表都不存在（approval_instance 只有 2 行迁移占位），没有可借用的批准原件。'],
  ['4 · 读取本次实际新安排',
   '派工接力岗按受权读取实际新安排；查阅不是接收正式命令，也不是开工。',
   '缺：新实体派工记录 0 组（production/demands 的 allocatedGroups），没有新安排可读。'],
];

export default function RecoveryPlanningWorkspace() {
  const real = useRecoveryBacklog();
  const n = (v) => Number(v || 0).toLocaleString('zh-CN');
  return <section className="task-journey">
    <header><small>生产计划 / 余量重新排程</small><h1>恢复生产安排</h1></header>

    <div className="task-boundary">
      <strong>真实边界（本页只读真数，不办理恢复）</strong>
      <p>{real.loading ? '正在读取恢复口径…'
        : real.error ? `恢复口径读取失败：${real.error}`
        : `待排余量 ${n(real.remainderOrders)} 单 / ${n(Math.round(real.remainderKg))} kg；欠料（负结存）${n(real.shortage)} 条；新实体派工记录 ${n(real.allocatedGroups)} 组。`}</p>
      <p>恢复／重排动作在库里是 0 次：没有恢复意图、没有采纳记录、没有新派工。本页不放任何「已经排成 3＋2」的结果。</p>
    </div>

    {steps.map(([title, what, gap]) => <section className="surface task-source" key={title}>
      <h2>{title}</h2>
      <p>{what}</p>
      <p className="ui-hint">{gap}</p>
    </section>)}

    <section className="surface task-source">
      <h2>恢复安排明细</h2>
      <p className="ui-hint">列头按设计保留；恢复意图、候选、独立审核与采纳都还没有记录，所以表里没有数据行（空态是事实，不是占位）。</p>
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
      <h2>这一步要落地得先有什么</h2>
      <ul>
        <li>恢复意图与原始关闭谱系的承接表（现在没有）。</li>
        <li>资源日历／产能占用／材料可用量的查询端点（现在没有）。</li>
        <li>候选求解服务（现在没有）。</li>
        <li>独立审核与采纳两张契约表（现在没有，approval_instance 只有迁移占位）。</li>
      </ul>
      <p className="ui-hint">这四项到位前，「恢复排程」只能人工用真数（待排余量、欠料、在制）在系统外算，系统内不记录、不宣称。</p>
    </section>
  </section>;
}
