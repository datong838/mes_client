// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p043）：这页原来 3 个客户全是编的 ——
// KH-2026-001~003 + 联系人「林女士 / 周先生 / 陈女士」+ 合作状态，页头还写着「本次案例」。
// 实测真况：客户主数据是真的，在新表 business_partner（648 行，customer_enabled = true 共 **34 家**），
// 名称只在 bp.name 里（老库 khddml 只有 khdm 编码，没有客户名）。
// 老库与新库都没有「联系人」与「合作状态」字段，所以这两项不展示，改为展示真实的客户编码、币种、账期与状态。
import React, {useEffect, useState} from 'react';
import './customerSelectorReview.css';
import {useWorkspaceSnapshot, useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';

const fmtDays = (v) => (v === null || v === undefined ? '未记录' : `${v} 天`);

export default function CustomerSelectorReview({onBack}) {
  const pendingRequest = useWorkspaceSnapshot('quote-customer-selection');
  const [request] = useState(pendingRequest);
  const rows = useWorkspaceSnapshot('quote-review-rows');
  const setNavigationState = useWorkspaceNavigationState();
  const [customers, setCustomers] = useState(null);
  const [total, setTotal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {if (request) setNavigationState('quote-customer-selection', null);}, [request, setNavigationState]);

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/customer-partners?pageSize=100', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) { setCustomers(Array.isArray(d.items) ? d.items : []); setTotal(Number(d.total ?? 0)); } })
      .catch((e) => { if (alive) { setErr(String(e.message || e)); setCustomers([]); } });
    return () => { alive = false; };
  }, []);

  const quoteRow = request && rows?.find((row) => row.id === request.rowId);

  function returnToQuote(customer) {
    if (customer && quoteRow) setNavigationState('quote-review-rows', rows.map((row) => (row.id === quoteRow.id ? {...row, customer: customer.name} : row)));
    setNavigationState('quote-customer-selection', null);
    window.location.hash = '#quotation';
  }

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const [confirmed, setConfirmed] = useState('');
  const list = customers || [];
  const visible = list.filter((item) => `${item.code}${item.name}`.includes(query.trim()));
  const current = list.find((item) => item.code === selected);
  const result = list.find((item) => item.code === confirmed);

  return <main className="customer-selector-review">
    <header className="cu-head"><div><p>报价编制 / 选择客户</p><h1>选择报价客户</h1><span>按客户名称或编号查找并查看资料。</span></div><button type="button" onClick={() => (quoteRow ? returnToQuote() : onBack ? onBack() : (window.location.hash = '#design-overview'))}>{quoteRow ? '取消并返回报价单' : '返回设计总览'}</button></header>

    <p className="cu-note">{err
      ? `客户主数据读取失败（${err}），本页不摆任何编造的客户。`
      : `客户来自业务伙伴主数据（business_partner，customer_enabled 共 ${total === null ? '…' : total} 家）。现有数据只有客户编码没有客户名；联系人与合作状态两套库都没有字段，本页不给。`}</p>

    <div className="cu-grid">
      <section className="cu-panel">
        <h2>客户列表</h2>
        <p aria-live="polite">显示 {visible.length} 位客户（本页取 {list.length} 家，共 {total === null ? '…' : total} 家）</p>
        <label className="cu-field">搜索客户<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="输入客户名称或编号"/></label>
        <div className="cu-options" role="group" aria-label="选择客户">
          {visible.map((item) => <button type="button" key={item.code} aria-pressed={selected === item.code} onClick={() => setSelected(item.code)}>
            <span><strong>{item.name}</strong><small>{item.code} · 币种 {item.currency || '未记录'} · 账期 {fmtDays(item.paymentTermsDays)}</small></span>
            <em>{item.status || '状态未记录'}{confirmed === item.code ? ' · 已确认' : ''}</em>
          </button>)}
        </div>
        {customers !== null && visible.length === 0 && <div className="cu-empty">
          <p>{list.length === 0 ? '客户主数据是空的。' : '没有匹配的客户。'}</p>
          <button type="button" onClick={() => setQuery('')}>清除搜索</button>
        </div>}
      </section>

      <section className="cu-panel" aria-live="polite">
        <h2>所选客户预览</h2>
        {current ? <>
          <p>请核对客户编码与账期后确认选择。</p>
          <dl className="cu-facts">
            <div><dt>客户编号</dt><dd>{current.code}</dd></div>
            <div><dt>客户名称</dt><dd>{current.name}</dd></div>
            <div><dt>币种</dt><dd>{current.currency || '未记录'}</dd></div>
            <div><dt>账期</dt><dd>{fmtDays(current.paymentTermsDays)}</dd></div>
            <div><dt>状态</dt><dd>{current.status || '未记录'}</dd></div>
            <div><dt>税号</dt><dd>{current.taxNo || '未记录'}</dd></div>
          </dl>
          <button className="cu-confirm" type="button" onClick={() => (quoteRow ? returnToQuote(current) : setConfirmed(current.code))}>{quoteRow ? '带回报价行：' : '确认选择 '}{current.name}</button>
          <div className="cu-next"><strong>下一步</strong><p>销售岗位核对客户资料及报价需求，再按实际流程办理。</p></div>
        </> : <div className="cu-empty"><strong>尚未选择客户</strong><p>从列表中选择一家客户，查看编码、币种与账期。</p></div>}
        <div className="cu-result"><strong>本页选择结果</strong><p>{result ? `${result.code} · ${result.name}` : '尚未确认任何客户'}</p><small>本次选择仅用于界面演示，不影响实际资料。</small></div>
      </section>
    </div>
  </main>;
}
