// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p055）：这页原来整套本人工资是编的 ——
// 员工「李明 EMP-2026-024」、工资单 PR-2026-0101、2026 年 10 月、应发 6,800 元
// （基本 5,000 + 岗位补贴 800 + 计件 1,000）、责任岗「薪资专员 周航」、疑问单 YW-2026-0168。
// 实测真况（page/finance-reality-summary）：payroll_run 1 行、payroll_line 1 行都是迁移占位；
// payroll_employee_statement 无记录、payroll_statement_line 0 行、payroll_appeal 0 条
// —— 没有工资条、没有明细行、没有申诉。本人工资目前无法查看。
// 「只对本人可见 / 已支付历史与更正分开 / 本页只读」三条规则保留；疑问草稿保留（本地，不发送）。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderChangePreviewVisual/orderChangePreview.css';
import './payslipPreview.css';
import '../peopleTaskRoute/peopleShell.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function PayslipPreview() {
  const [question, setQuestion] = useWorkspaceState('payslip-preview-question', '');
  const [show, setShow] = useWorkspaceState('payslip-preview-show', false);
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/finance-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  return <main className="oc-preview">
    <header><div><p>个人工作台 / 工资查看</p><h1>查看本人工资明细</h1><span>了解工资构成并核对疑问。</span></div><a href="#people-journey">返回人员薪资跟进</a></header>

    <section className="oc-order">
      <div><span>员工</span><strong>按当前登录人</strong><small>本页不指定具体员工</small></div>
      <div><span>工资月份</span><strong>无（没有工资条）</strong><small>payroll_employee_statement 无记录</small></div>
      <div><span>应发合计</span><strong>未产生</strong><small>工资单 {real ? fmtN(real.payrollRuns) : '…'} 行（迁移占位）</small></div>
      <div><span>责任岗</span><strong>薪资专员岗</strong><small>本人可查看 · 他人遮蔽</small></div>
    </section>

    <p role="status" style={{margin: '10px 0', color: '#687a91', lineHeight: 1.7}}>
      {err
        ? `工资口径读取失败（${err}），本页不摆任何编造的工资单与金额。`
        : `现有数据口径：工资单 ${real ? fmtN(real.payrollRuns) : '…'} 行、工资行 ${real ? fmtN(real.payrollLines) : '…'} 行都是迁移占位；工资条 ${real ? fmtN(real.payrollStatements) : '…'} 份、明细行 0、申诉 ${real ? fmtN(real.appeals !== undefined ? real.appeals : 0) : '…'} 条 —— 没有算过的工资，所以本人暂时看不到工资明细。`}
    </p>

    <div className="pq-todo">
      <div className="pq-todo-item" role="status" style={{cursor: 'default'}}>
        <span className="pq-todo-line"><strong>没有工资条</strong><em>无记录</em></span>
        <span>本页不摆「已支付历史」与「计件疑问」这类编造条目；工资条要等 payroll_employee_statement 有真实行。</span>
        <span className="pq-todo-meta"><span>金额/数量 <b>未产生</b></span><span>期间 <b>未指定</b></span><span>责任岗 <b>薪资专员岗</b></span></span>
      </div>
    </div>

    <div className="oc-columns">
      <section className="oc-card">
        <h2>工资构成</h2>
        <p>没有工资条，就没有可展开的工资构成。</p>
        <table><thead><tr><th>项目</th><th>金额</th></tr></thead>
          <tbody>
            <tr><td>基本工资</td><td>未产生</td></tr>
            <tr><td>岗位补贴</td><td>未产生</td></tr>
            <tr><td>计件工资</td><td>未产生</td></tr>
            <tr><td>应发合计</td><td>未产生</td></tr>
          </tbody></table>
        <small>实际支付及扣款情况请以正式工资单与支付核实记录为准；本库两者都没有。</small>
        <div className="pq-exception">
          <article className="stop"><strong>工资明细只对本人可见</strong><p>本页只展示本人的工资构成；他人的应发、扣项与实发金额在系统内一律遮蔽，人事与薪资经办看到的是编号、期间与状态。</p></article>
          <article className="warn"><strong>已支付历史与更正分开</strong><p>已支付历史按原记录保留；后续更正只调整拟调整金额，差额单独核对与支付。</p></article>
          <article className="ok"><strong>本页只读</strong><p>查看不会修改工资记录、不发布工资，也不发起支付。</p></article>
        </div>
      </section>

      <section className="oc-card">
        <h2>对工资有疑问</h2>
        <p>填写需要人事岗位核对的内容，查看提交前预览。这里只留本地草稿，不发送、不建申诉。</p>
        <label>需要核对的内容<input value={question} onChange={(event) => {setQuestion(event.target.value); setShow(false);}} placeholder="例如：请核对计件数量"/></label>
        <button type="button" onClick={() => setShow(true)}>预览疑问</button>
        {show && <div className="oc-next">
          <strong>待核对内容</strong>
          <p>当前登录人 · 未指定工资期间（没有工资条可关联）</p>
          <p>{question.trim() || '尚未填写'}</p>
          <p>本页预览不会发送消息或提交申诉。</p>
        </div>}
        <div className="pq-outcome"><strong>疑问草稿（未编号）</strong><p>提交人：本人 · 状态：草稿未提交</p><p>本次填写不上账、不修改工资、不提交申诉，也不发起支付。</p></div>
        <small>本页面只读本人工资资料，不提供他人薪资查询入口。</small>
      </section>
    </div>
  </main>;
}
