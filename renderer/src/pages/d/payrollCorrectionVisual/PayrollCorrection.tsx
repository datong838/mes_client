// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p034）：这页原来整套工资更正是编的 ——
// 原记录 PR-2026-0101 · ¥6,000.00 已支付、更正草稿 GZ-2026-0166 · ¥6,200.00、差额 JC-2026-0166 · ¥200.00，
// 责任岗写死「财务何静 / 薪资专员周航 / 薪资负责人韩冰」。
// 实测真况（page/finance-reality-summary）：payroll_run 1 行、payroll_line 1 行（都是迁移占位，
// 不是算过的工资单）；payroll_adjustment 0、payroll_employee_statement 0、payroll_statement_line 0、
// payroll_payment_allocation 0、payroll_appeal 0 —— 没有工资条、没有调整单、没有支付分摊，也没有申诉。
// 所以「原记录 / 更正草稿 / 后续核对」三段结构保留（分工是对的），但三段都没有单据可看，
// 金额与单号一律不写，只上真数与缺口。
import React, {useEffect, useState} from 'react';
import './payrollCorrection.css';
import '../peopleTaskRoute/peopleShell.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function PayrollCorrection() {
  const [selected, setSelected] = useState('original');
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

  const views = [
    {
      id: 'original', label: '原记录', code: '无（没有工资条）', amount: '未产生', status: '无已支付历史',
      detail: `原记录要来自算过的工资单与支付记录：payroll_run ${real ? fmtN(real.payrollRuns) : '…'} 行、payroll_line ${real ? fmtN(real.payrollLines) : '…'} 行都是迁移占位，payroll_payment_allocation ${real ? fmtN(real.payrollAllocations) : '…'} 行。没有支付分摊记录，就谈不上「已支付历史」。`,
      date: '无', period: '未指定期间', owner: '薪资专员岗',
      next: '先有算过的工资单与支付记录，才有原记录可看。',
    },
    {
      id: 'draft', label: '更正草稿', code: '无（没有调整单）', amount: '未产生', status: '无草稿',
      detail: `更正草稿要落 payroll_adjustment，实测 ${real ? fmtN(real.payrollAdjustments) : '…'} 行。没有原记录也就没有「拟调整金额」与差额，草稿无处生成。`,
      date: '未发生', period: '未指定期间', owner: '薪资专员岗',
      next: '更正依据（原记录 + 差额理由）齐了再谈草稿；草稿不代表已批准或已支付。',
    },
    {
      id: 'review', label: '后续核对', code: '无（没有核对单）', amount: '未产生', status: '无核对记录',
      detail: `核对与差额要独立成单：payroll_appeal 无记录、payroll_adjustment 无记录。库里没有「差额待核」这类记录。`,
      date: '未发生', period: '未指定期间', owner: '薪资负责人岗',
      next: '核对、审批、支付是三步；本库一步都没发生过。',
    },
  ];

  const exceptions = [
    {tone: 'stop', title: '已支付历史不被更正覆盖', text: '更正只调整拟调整金额与差额，不改写也不删除原工资单与支付记录。本库没有可改写的原记录。'},
    {tone: 'warn', title: '更正与支付是两件事', text: '更正草稿经核对与审批后，差额仍需由财务单独发起支付；草稿已提交不等于差额已到账。'},
    {tone: '', title: '本人、代办与审批分离', text: '本人查看自己的工资条与更正说明；代办只能看授权范围内的摘要；审批由薪资负责人单独执行。'},
    {tone: 'ok', title: '差额单独成单', text: '差额独立编号、独立核对，不并入下一期工资计算，避免与当期金额混淆。'},
  ];

  const current = views.find((item) => item.id === selected) || views[0];

  return <main className="pcd-page">
    <header className="pcd-header"><div><p>本人资料 / 工资更正</p><h1>查看本人工资更正草稿</h1><span>分别查看原记录和拟调整内容。</span></div><a href="#people-journey">返回人员与薪资跟进</a></header>
    <div className="pcd-notice">{err
      ? `工资口径读取失败（${err}），本页不摆任何编造的工资单号与金额。`
      : `现有数据口径：工资单 ${real ? fmtN(real.payrollRuns) : '…'} 行、工资行 ${real ? fmtN(real.payrollLines) : '…'} 行（迁移占位）、调整单 ${real ? fmtN(real.payrollAdjustments) : '…'} 行、工资条 ${real ? fmtN(real.payrollStatements) : '…'} 份、支付分摊 ${real ? fmtN(real.payrollAllocations) : '…'} 行 —— 没有算过的工资，也没有更正。本页只展示本人的原记录、更正草稿与差额核对，不展示他人资料；查看不会修改历史、不会提交更正，也不会付款。`}</div>

    <section className="pcd-summary">
      <div><span>工资期间</span><strong>未指定</strong><small>没有工资单，谈不上期间</small></div>
      <div><span>已支付历史</span><strong>未产生</strong><small>支付分摊 无记录</small></div>
      <div><span>拟调整差额</span><strong>未产生</strong><small>没有原记录可比</small></div>
      <div><span>责任岗</span><strong>薪资专员岗</strong><small>审批 薪资负责人岗（不写具体人）</small></div>
    </section>

    <div className="pq-todo">{views.map((item) => <button key={item.id} type="button" className="pq-todo-item" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
      <span className="pq-todo-line"><strong>{item.label}</strong><em>{item.status}</em></span>
      <span>{item.code}</span>
      <span className="pq-todo-meta"><span>金额/数量 <b>{item.amount}</b></span><span>期间 <b>{item.period}</b></span><span>责任岗 <b>{item.owner}</b></span></span>
    </button>)}</div>

    <div className="pcd-layout">
      <section className="pcd-card">
        <h2>选择查看内容</h2>
        <p>原记录、更正草稿和后续核对分别查看。</p>
        <div className="pcd-options" aria-label="工资更正资料">{views.map((item) => <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div>
        <div className="pcd-history"><strong>已支付历史保持不变</strong><p>拟调整金额不会覆盖原工资或支付记录。</p></div>
      </section>

      <section className="pcd-card pcd-detail" aria-live="polite">
        <div className="pcd-detail-head"><div><p className="pcd-kicker">本人工资 / 无期间</p><h2>{current.label}</h2></div><span>{current.status}</span></div>
        <div className="pcd-amount"><span>{selected === 'original' ? '原记录金额' : selected === 'draft' ? '拟调整金额' : '拟调整差额'}</span><strong>{current.amount}</strong><small>本页不展示编造的金额</small></div>
        <dl className="pcd-facts">
          <div><dt>单据编号</dt><dd>{current.code}</dd></div>
          <div><dt>{selected === 'original' ? '支付日期' : selected === 'draft' ? '草稿状态' : '核对状态'}</dt><dd>{current.date}</dd></div>
          <div><dt>所属期间</dt><dd>{current.period}</dd></div>
          <div><dt>责任岗</dt><dd>{current.owner}</dd></div>
          <div><dt>说明</dt><dd>{current.detail}</dd></div>
        </dl>
        <div className="pq-exception">{exceptions.map((item) => <article key={item.title} className={item.tone}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div>
        <div className="pq-outcome"><strong>{current.label}</strong><p>当前状态：{current.status} · 所属期间 {current.period} · 责任岗 {current.owner}</p><p>本次查看不上账、不修改已支付历史、不提交更正，也不发起任何支付。</p></div>
        <div className="pcd-note"><strong>下一步</strong><p>{current.next}</p></div>
        <a className="pcd-link" href="#payroll-settlement">查看薪资工作区 →</a>
        <small className="pcd-hint">进入工作区后请重新选择资料，页面不会自动带入。</small>
      </section>
    </div>
  </main>;
}
