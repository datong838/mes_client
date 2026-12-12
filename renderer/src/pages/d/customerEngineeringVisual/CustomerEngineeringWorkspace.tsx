// @ts-nocheck — 视觉稿移植（九十三节）
//
// 2026-12-10（Q63）：本页原来是一台「客户确认沙盒」——27 个案例 + 2,658 行合成请求/响应
// （假客户/法人、假规格版本、假联系人与假回复原话），把合成 payload 当「独立批准」的证据展示。
//
// 按用户要求（不存在演练数据，静态假数据一律去掉）：
//   · 删掉 engineeringApprovals.ts（2,658 行）与 engineeringModel.ts（状态机）；
//   · 本页只保留**规则文案**（10 个动作的口径、6 个办理环节、26 条边界规则）；
//   · 页头给真库口径：客户确认单 22 张（草稿 18 / 已归档 4 / **已确认 0**）、客户字段缺失 22/22；
//   · 页面不出现任何客户名、规格版本号与回复原话。
import React from 'react';
import {useConfirmDocSummary} from './useConfirmDocSummary';
import {labels, actionRules, route, rules} from './engineeringFixtures';
import './customerEngineering.css';

export default function CustomerEngineeringWorkspace() {
  const real = useConfirmDocSummary();
  const actions = Object.keys(labels);
  return <div className="ceng-workspace"><main className="ceng-main">
    <header className="ceng-heading">
      <div>
        <small>工程 / 客户确认与授权</small>
        <h1>客户确认与授权</h1>
        <p className="ui-hint">先核客户与原件，再登记回复、独立核验、逐项评价条件；采用决定不等于工程发布。</p>
        <p className="ui-state" role="status">
          {real.loading ? '正在读取客户确认单口径…'
            : real.error ? ('客户确认单口径读取失败：' + real.error)
            : `真库：客户确认单 ${real.total} 张（草稿 ${real.draft} / 已归档 ${real.archived} / 已确认 ${real.confirmed}），`
              + `客户字段缺失 ${real.customerMissing}/${real.total} —— 库里没有任何一张「客户已确认」的单据。`}
        </p>
      </div>
    </header>

    <section className="surface ceng-panel" aria-label="确认单空态">
      <p className="ceng-block" role="status">
        当前没有可展示的客户确认记录：22 张确认单全部是草稿或已归档，已确认为 0；客户字段 22/22 缺失，
        无法把任何一张单与真实客户对应。本页因此不显示客户名、规格版本与回复原话。
      </p>
    </section>

    <section className="surface ceng-panel" aria-label="十个动作的口径">
      <h2>每个动作各自能做什么</h2>
      <div className="ceng-table-wrap"><table>
        <thead><tr><th>动作</th><th>口径与边界</th></tr></thead>
        <tbody>{actions.map((key) => <tr key={key}>
          <td><strong>{labels[key]}</strong></td>
          <td>{actionRules[key]}</td>
        </tr>)}</tbody>
      </table></div>
    </section>

    <section className="surface ceng-panel" aria-label="办理路线">
      <h2>整件事怎样从头办到尾</h2>
      {route.map(([name, text], i) => <article className="ceng-route" key={name}>
        <h3>{i + 1} · {name}</h3>
        <p>{text}</p>
      </article>)}
      <p className="ceng-note">本页只说明边界，没有「一键确认」「自动发布」「代替客户同意」这类按钮。</p>
    </section>

    <section className="surface ceng-panel" aria-label="边界规则清单">
      <h2>26 条边界规则</h2>
      <p className="ceng-note">每条都是办理时必须守住的约束，不针对任何一张具体单据。</p>
      <div className="ceng-table-wrap"><table>
        <thead><tr><th>类别</th><th>规则</th></tr></thead>
        <tbody>{rules.map(([kind, text], i) => <tr key={i}>
          <td>{kind}</td><td>{text}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
  </main></div>;
}
