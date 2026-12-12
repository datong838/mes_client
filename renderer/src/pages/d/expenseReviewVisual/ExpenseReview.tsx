// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p037）：这页原来两张费用单全是编的 ——
// BX-2026-018 员工报销 ¥680.00（客户拜访交通费、票据 4 张）、
// FY-2026-031 模具维护费用 ¥1,200.00（模具 MJ-2026-031 清洁检查）。
// 实测真况：expense_document 0 / expense_lifecycle_control 0 / expense_lifecycle_event 0 /
// commission_expense_allocation 0 / mold_maintenance_expense_allocation 0 /
// transport_freight_expense_application 0 —— 一张费用单、一条费用流水都没有；
// 老库也没有报销/费用表（按 bx / fy 查 kind 只有设备信息 pubsbxx 命中）。
// 所以三种视角（费用单据 / 凭证依据 / 审核与付款）保留，内容一律空态，金额与单号不写。
import React, {useEffect, useState} from 'react';
import './expenseReview.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function ExpenseReview() {
  const [selected, setSelected] = useState('none');
  const [view, setView] = useState('document');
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

  const examples = [
    {id: 'employee', label: '员工报销', number: '无（没有报销单）', amount: '未产生'},
    {id: 'mold', label: '模具维护费用', number: '无（没有维护费用单）', amount: '未产生'},
  ];

  const current = {
    label: '费用单',
    title: '没有费用单可核',
    number: '无',
    dept: '未记录',
    purpose: `费用单据要落 expense_document，实测 ${real ? fmtN(real.expenseDocs) : '…'} 行；费用流转记录 ${real ? fmtN(real.expenseEvents) : '…'} 行；运输费用申请 ${real ? fmtN(real.freightApps) : '…'} 行。这三张表都是空的，所以没有用途、部门与金额可核。`,
    basis: '凭证依据要挂在费用单上；没有费用单就没有票据张数与合计。',
    review: '无审核记录',
    reviewDetail: `expense_lifecycle_event 0 行 —— 没有部门负责人核对、也没有财务复核这类记录。`,
    payment: '无付款记录',
    paymentDetail: `payment 表 0 笔；复核与付款是本系统都没有承接的动作。`,
  };

  return <main className="erd-page">
    <header className="erd-header"><div><p>财务工作 / 费用与报销</p><h1>费用与报销核对</h1><span>选择费用单，核对用途、金额、凭证及审核付款状态。</span></div><a href="#settlement-journey">返回结算跟进</a></header>

    <div className="erd-notice">{err
      ? `费用口径读取失败（${err}），本页不摆任何编造的费用单与金额。`
      : `真库口径：费用单 ${real ? fmtN(real.expenseDocs) : '…'} 张、费用流转 ${real ? fmtN(real.expenseEvents) : '…'} 条、运输费用申请 ${real ? fmtN(real.freightApps) : '…'} 张 —— 一张费用单都没有。本页不开票、不审核、不付款；核对完成也不等于已付款。`}</div>

    <div className="erd-layout">
      <section className="erd-card">
        <h2>选择费用单</h2>
        <p>员工报销与内部维护费用分别核对。</p>
        <div className="erd-options" aria-label="费用单">
          {examples.map((item) => <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
            <span>{item.label}</span><small>{item.number} · {item.amount}</small>
          </button>)}
        </div>
        <p className="erd-note" style={{margin: '12px 0 0'}}>
          两类都没有单据：报销与维护费用各需要「费用单 + 凭证附件 + 审核流转」三样，现在一样都没有。
        </p>
      </section>

      <section className="erd-card erd-detail" aria-live="polite">
        <div className="erd-detail-head"><div><p className="erd-kicker">费用单 / 无</p><h2>{current.title}</h2></div><span>无记录</span></div>
        <div className="erd-amount"><span>费用金额</span><strong>未产生</strong><small>本页不展示编造的金额</small></div>
        <nav className="erd-view-tabs" aria-label="费用查看视角">
          {[['document', '费用单据'], ['evidence', '凭证依据'], ['status', '审核与付款']].map(([id, label]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}
        </nav>
        <div aria-live="polite">
          {view === 'document'
            ? <dl className="erd-facts">
              <div><dt>单据编号</dt><dd>{current.number}</dd></div>
              <div><dt>费用归属部门</dt><dd>{current.dept}</dd></div>
              <div><dt>费用用途</dt><dd>{current.purpose}</dd></div>
            </dl>
            : view === 'evidence'
              ? <div className="erd-view-detail"><strong>凭证依据</strong><p>{current.basis}</p><small>仅展示凭证名称与张数，本页不打开、不上传原件。</small></div>
              : <div className="erd-progress">
                <section><span>审核状态</span><strong>{current.review}</strong><p>{current.reviewDetail}</p></section>
                <section><span>付款状态</span><strong>{current.payment}</strong><p>{current.paymentDetail}</p></section>
              </div>}
        </div>
        <div className="erd-note"><strong>核对 ≠ 付款</strong><p>费用核对只确认用途、金额与凭证；付款要由出纳按付款单单独办理，本页不发起任何付款。</p></div>
      </section>
    </div>
  </main>;
}
