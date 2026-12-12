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
import React from 'react';
import {useOrderLifecycleSummary} from './useOrderLifecycleSummary';
import {labels, actionRules, route, rules} from './lifecycleFixtures';
import './orderLifecycle.css';

export default function OrderLifecycleWorkspace() {
  const real = useOrderLifecycleSummary();
  const actions = Object.keys(labels);
  return <div className="olife-workspace"><main className="olife-main">
    <header className="olife-heading">
      <div>
        <small>销售与订单 / 范围变更与后续责任</small>
        <h1>订单变更与生命周期</h1>
        <p className="ui-hint">先看原承诺、实际影响和责任，再办理变更、暂停、关闭或有界重开。本页只说明规则与边界，不展示任何具体订单。</p>
        <p className="ui-state">
          {real.loading ? '正在读取订单全库口径…'
            : real.error ? ('订单全库口径读取失败：' + real.error)
            : `真库：订单 ${real.orders.toLocaleString('zh-CN')} 张 / 明细 ${real.lines.toLocaleString('zh-CN')} 行；`
              + '变更申请、关闭、重开的记录 0 条（这些契约表还没有落地），所以本页不给任何示例单据。'}
        </p>
      </div>
    </header>

    <section className="surface olife-editor" aria-label="变更记录空态">
      <p className="olife-block" role="status">
        当前没有订单变更记录：变更申请、独立批准、影响快照、批次关闭与重开流水在新库都是 0 条
        （engineering_change_plan 0 / order_change_request 0）。要真正办理，先要有这几张表与对应的申请—批准接口。
      </p>
    </section>

    <section className="surface olife-editor" aria-label="五个动作的口径">
      <h2>五个动作各自的边界</h2>
      <div className="olife-table-wrap"><table>
        <thead><tr><th>动作</th><th>口径与边界</th></tr></thead>
        <tbody>{actions.map((key) => <tr key={key}>
          <td><strong>{labels[key]}</strong></td>
          <td>{actionRules[key]}</td>
        </tr>)}</tbody>
      </table></div>
    </section>

    <section className="surface olife-editor" aria-label="办理路线">
      <h2>整件事怎样从头办到尾</h2>
      {route.map(([name, text], i) => <article className="olife-route-detail" key={name}>
        <h3>{i + 1} · {name}</h3>
        <p>{text}</p>
      </article>)}
      <p className="olife-note">本页只列这些边界，没有「通过全部影响」「自动发货」「恢复全部资源」这类按钮。</p>
    </section>

    <section className="surface olife-editor" aria-label="边界规则清单">
      <h2>26 条边界规则</h2>
      <p className="olife-note">每条都是办理时必须守住的约束，不针对任何一张具体订单。</p>
      <div className="olife-table-wrap"><table>
        <thead><tr><th>类别</th><th>规则</th></tr></thead>
        <tbody>{rules.map(([kind, text], i) => <tr key={i}>
          <td>{kind}</td><td>{text}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
  </main></div>;
}
