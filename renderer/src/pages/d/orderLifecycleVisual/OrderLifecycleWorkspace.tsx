// @ts-nocheck — 视觉稿移植（九十三节）
//
// 2026-12-10（Q62）：本页原来是一台「离线规则沙盒」——8,403 行合成请求/响应（假单号、假客户、假数量、假金额）
// + 一台完整状态机，把合成 payload 当「原申请 / 独立批准 / 影响快照 / 批次余额」的证据展示。
//
// 按用户要求（不存在演练数据，静态假数据一律去掉）：
//   · 删掉全部合成 payload 与状态机（lifecycleRecords.ts / lifecycleModel.ts 已删除）；
//   · 本页只保留**规则文案**（五个动作的口径、六个办理环节、26 条边界规则）；
//   · 页头给真库口径：订单 31,734 / 明细 29,701；变更、关闭、重开的记录 **0 条**；
//   · 页面上不出现任何具体单号、客户名与数量。
// 2026-12-17 整改（N05）：顶部加 B08 节点条；变更记录与明细对照合并为「左选单 · 右对照」；
// 动作边界 / 办理路线 / 26 条规则收进右侧「口径与来源」抽屉；整页走紧凑基线。
import React from 'react';
import {useOrderLifecycleSummary} from './useOrderLifecycleSummary';
import {useOrderChangeRecords, changeStatusLabel} from './useOrderChangeRecords';
import {useOrderLines} from './useOrderLines';
import {labels, actionRules, route, rules} from './lifecycleFixtures';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import './orderLifecycle.css';

// 顶部常驻链路节点条（B08 共享件）：订单 → 变更申请 → 影响评估 → 批准 → 执行。
// 本页是 SAL-04，高亮第 2 段「变更申请」；前置订单节点只读跳转，后置节点只做定位。
export const ORDER_LIFECYCLE_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '订单', hint: 'SAL-03 · N04', state: 'done', route: '/page/sales-orders' },
  { no: 2, label: '变更申请', hint: 'SAL-04 · 本页：申请 → 影响评估 → 独立批准 → 执行', state: 'current' },
  { no: 3, label: '影响评估', hint: 'SAL-04 · 交期 / 量 / 批次 / 余量', state: 'todo' },
  { no: 4, label: '批准', hint: '独立批准（非申请人）', state: 'todo' },
  { no: 5, label: '执行', hint: 'SAL-06 · N07 履约风险与岗位交接', state: 'todo', route: '/page/sales-handoff' },
];
export const ORDER_LIFECYCLE_STEPPER_GOAL = '订单 → 变更申请 → 影响评估 → 批准 → 执行';
export const ORDER_LIFECYCLE_STEPPER_HINT = '本页只读现有变更痕迹与订单明细对照：正式变更申请 / 影响评估 / 独立批准 / 执行表当前 0 行，规则与路线收进「口径与来源」。';

// 右侧「口径与来源」抽屉：五个动作边界、办理路线、26 条边界规则、真实端点与时限边界。
export function OrderLifecycleDrawer({ onClose }: { onClose: () => void }) {
  return <aside className="olife-drawer" data-testid="order-lifecycle-drawer" role="dialog" aria-label="口径与来源">
    <header><strong>口径与来源</strong><button type="button" className="button secondary" onClick={onClose}>关闭</button></header>

    <section>
      <h3>数据来源（真实端点）</h3>
      <ul className="olife-drawer-list">
        <li>变更痕迹：<code>GET /api/tnet/page/orderChangeScope</code>（现有登记痕迹按原字段只读展示，不等于正式变更申请单）</li>
        <li>订单明细：<code>GET /api/tnet/page/orderBatchPlanning/orderLines?orderNo=…</code>（订单行原值：订货量 / 计划发 / 实发 / 未发）</li>
        <li>全库口径：<code>GET /api/tnet/page/order-lifecycle-summary</code>（订单 / 明细 / 发货侧计数）</li>
        <li>正式变更申请、影响评估、独立批准、执行回执表当前 0 行：本页不预置任何变更单号、影响快照或执行结果。</li>
      </ul>
    </section>

    <section>
      <h3>五个动作各自的边界</h3>
      <table className="olife-drawer-table">
        <thead><tr><th>动作</th><th>口径与边界</th></tr></thead>
        <tbody>{Object.keys(labels).map((key) => <tr key={key}>
          <td><strong>{labels[key]}</strong></td>
          <td>{actionRules[key]}</td>
        </tr>)}</tbody>
      </table>
    </section>

    <section>
      <h3>整件事怎样从头办到尾</h3>
      {route.map(([name, text], i) => <article className="olife-route-detail" key={name}>
        <h4>{i + 1} · {name}</h4>
        <p>{text}</p>
      </article>)}
      <p className="olife-note">本页只列这些边界，没有「通过全部影响」「自动发货」「恢复全部资源」这类按钮。</p>
    </section>

    <section>
      <h3>{rules.length} 条边界规则</h3>
      <p className="olife-note">每条都是办理时必须守住的约束，不针对任何一张具体订单。</p>
      <table className="olife-drawer-table">
        <thead><tr><th>类别</th><th>规则</th></tr></thead>
        <tbody>{rules.map(([kind, text], i) => <tr key={i}>
          <td>{kind}</td><td>{text}</td>
        </tr>)}</tbody>
      </table>
    </section>

    <section>
      <h3>时限与数据边界</h3>
      <p>页面不设默认时限或 SLA；无真源一律留空待业务。查阅不代替独立批准。</p>
    </section>
  </aside>;
}

export default function OrderLifecycleWorkspace() {
  const real = useOrderLifecycleSummary();
  // 变更记录来自真端点（page/orderChangeScope，实测 4 条），不再写「0 条」。
  const changes = useOrderChangeRecords();
  // 看哪张单的明细：默认取第一条变更记录（有数据就直接看得见，不必先点一次）
  const [pickedNo, setPickedNo] = React.useState('');
  const activeNo = pickedNo || (changes.items[0]?.orderNo ?? '');
  const lines = useOrderLines(activeNo);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  return <div className="olife-workspace olife-compact"><main className="olife-main">
    <NodeStepper steps={ORDER_LIFECYCLE_NODE_STEPS} goal={ORDER_LIFECYCLE_STEPPER_GOAL} currentHint={ORDER_LIFECYCLE_STEPPER_HINT} />
    <header className="olife-heading">
      <div>
        <small>销售与订单 / 范围变更与后续责任</small>
        <h1>订单变更与生命周期</h1>
        <p className="ui-hint">先看原承诺、实际影响和责任，再办理变更、暂停、关闭或有界重开。</p>
        <p className="ui-state">
          {real.loading ? '正在读取订单全库口径…'
            : real.error ? ('订单全库口径读取失败：' + real.error)
            : `订单 ${real.orders.toLocaleString('zh-CN')} 张 / 明细 ${real.lines.toLocaleString('zh-CN')} 行；`
              + (changes.loading ? '变更记录读取中…'
                : changes.error ? `变更记录读取失败：${changes.error}`
                : `已有变更记录 ${changes.total} 条。`)}
        </p>
      </div>
      <div className="olife-head-actions"><button type="button" className="button secondary olife-drawer-btn" onClick={() => setDrawerOpen(true)}>口径与来源</button></div>
    </header>

    <div className="olife-split">
      {/* 左：变更记录（接真端点 page/orderChangeScope，按真实字段出列，点单号切换右侧对照）。 */}
      <section className="surface olife-editor olife-records" aria-label="订单变更记录">
        <h2>变更 / 关闭 / 重开记录</h2>
        <p className="olife-note">
          记录取自订单变更登记（原交期 → 变更后交期、原因、申请人、申请时间）。
          关闭与重开流水在现有数据里仍为空，有记录后会出现在本表。
        </p>
        <div className="olife-table-wrap"><table>
          <thead><tr>
            <th>订单号</th><th>客户</th><th>原交期</th><th>变更后交期</th>
            <th>原因</th><th>申请人</th><th>申请时间</th><th>状态</th>
          </tr></thead>
          <tbody>
            {changes.loading ? (
              <tr><td colSpan={8} className="olife-block" role="status">正在读取变更记录…</td></tr>
            ) : changes.error ? (
              <tr><td colSpan={8} className="olife-block" role="status">变更记录读取失败：{changes.error}</td></tr>
            ) : changes.items.length === 0 ? (
              <tr><td colSpan={8} className="olife-block" role="status">现有数据没有订单变更记录。</td></tr>
            ) : changes.items.map((row) => <tr key={row.id} className={activeNo === row.orderNo ? 'is-active' : undefined}>
              <td><button type="button" className="link" aria-pressed={activeNo===row.orderNo} onClick={()=>setPickedNo(row.orderNo)}><strong>{row.orderNo}</strong></button>{row.customerOrderNo ? <small> · 客户单 {row.customerOrderNo}</small> : null}</td>
              <td>{row.customerName || '—'}</td>
              <td>{row.originalDeliveryDate || '—'}</td>
              <td>{row.changedDeliveryDate || '—'}</td>
              <td>{row.reason || '—'}</td>
              <td>{row.requestedBy || '—'}{row.requestedByCode ? `（${row.requestedByCode}）` : ''}</td>
              <td>{row.requestedAt || '—'}</td>
              <td>{changeStatusLabel(row.status)}</td>
            </tr>)}
          </tbody>
        </table></div>
      </section>

      {/* 右：订单明细与变更对照（订单行一直在库里 khddnr 19,959 行，按选中单号列真明细）。 */}
      <section className="surface olife-editor olife-lines" aria-label="订单明细与变更对照">
        <h2>订单明细与变更对照{activeNo ? `（${activeNo}）` : ''}</h2>
        <p className="olife-note">
          订货量、计划发、实发都来自订单行原值；未发 = 订货 − 实发（取非负）。点左侧任一单号可切换查看。
        </p>
        <div className="olife-table-wrap"><table>
          <thead><tr><th>订单行</th><th>产品</th><th>订货量</th><th>计划发</th><th>实发</th><th>未发</th><th>交期</th></tr></thead>
          <tbody>
            {!activeNo ? (
              <tr><td colSpan={7} className="olife-block" role="status">现有数据没有可对照的订单号（变更记录为空）。</td></tr>
            ) : lines.loading ? (
              <tr><td colSpan={7} className="olife-block" role="status">正在读取该单的订单明细…</td></tr>
            ) : lines.error ? (
              <tr><td colSpan={7} className="olife-block" role="status">订单明细读取失败：{lines.error}</td></tr>
            ) : lines.items.length === 0 ? (
              <tr><td colSpan={7} className="olife-block" role="status">订单 {activeNo} 在订单行里没有记录（可能只有单头、或行已并入其他批次）。</td></tr>
            ) : lines.items.map((row) => <tr key={row.orderId}>
              <td><strong>{row.orderId}</strong>{row.customerOrderNo ? <small> · 客户单 {row.customerOrderNo}</small> : null}</td>
              <td>{row.sku || '—'}</td>
              <td>{row.quantity}</td>
              <td>{row.plannedShipped}</td>
              <td>{row.actualShipped}</td>
              <td>{row.unshipped}</td>
              <td>{row.dueDate || '—'}</td>
            </tr>)}
          </tbody>
        </table></div>
      </section>
    </div>

    <div className="olife-footbar">
      <p className="olife-note">五个动作的边界、办理路线与 {rules.length} 条边界规则收进「口径与来源」抽屉；本页不提供「通过全部影响」「自动发货」「恢复全部资源」这类按钮。</p>
      <button type="button" className="button secondary" onClick={() => setDrawerOpen(true)}>查看口径与来源</button>
    </div>

    {drawerOpen ? <OrderLifecycleDrawer onClose={() => setDrawerOpen(false)} /> : null}
  </main></div>;
}
