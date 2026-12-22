// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import './quoteReview.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useFinanceReality,describeFinance} from '../shared/useFinanceReality';

export default function QuoteReview() {
  // 2026-12-10（Q68）：原来整页是 BJ-2026-053 一张编好的报价（10 吨 × ¥20,000 = ¥200,000，成本参考 ¥180,000）。
  // customer_quote / customer_quote_line 都 0 行 —— 新实体一次报价都没发起过，这里不再展示任何报价金额。
  const real = useFinanceReality();
  const [view,setView] = useWorkspaceState('quote-review-view','quote');
  const [reviewNote,setReviewNote] = useWorkspaceState('quote-review-note','请核对材料和运输费用后，再确认报价条件。');
  return <main className="qrd-page">
    <header className="qrd-header"><div><p>销售工作 / 报价审阅</p><h1>查看报价与审阅意见</h1><span>分别查看报价明细、成本参考和待确认事项。</span></div><a href="#sales-review-overview">返回销售协同</a></header>
    <div className="qrd-notice">{describeFinance(real,'quote')}</div>
    <section className="qrd-summary"><div><span>报价单</span><strong>{real.loading?'…':real.quotes} 张</strong><small>暂无可审的报价</small></div><div><span>报价行</span><strong>{real.loading?'…':real.quoteLines} 条</strong><small>没有产品与数量可看</small></div><div><span>审阅状态</span><strong>无可审对象</strong><small>报价未产生，谈不上发布</small></div></section>
    <div className="qrd-layout"><section className="qrd-card"><h2>选择查看内容</h2><p>报价和审阅意见分别查看。</p><div className="qrd-options" aria-label="报价查看视角"><button type="button" aria-pressed={view==='quote'} onClick={()=>setView('quote')}><span>报价明细</span><small>产品、数量和价格</small></button><button type="button" aria-pressed={view==='review'} onClick={()=>setView('review')}><span>审阅视角</span><small>成本参考与意见</small></button></div><div className="qrd-reminder"><strong>审阅待确认</strong><p>审阅意见尚未提交，报价未获批准。</p></div></section>
      <section className="qrd-card qrd-detail" aria-live="polite"><div className="qrd-detail-head"><div><p className="qrd-kicker">本页无报价编号 / {view==='quote'?'报价明细':'审阅视角'}</p><h2>{view==='quote'?'查看报价明细':'查看审阅意见'}</h2></div><span>待确认 · 未发布</span></div>{view==='quote' ? <><div className="qrd-price"><span>报价总额</span><strong>未产生</strong><small>本页不展示编好的单价与数量</small></div><dl className="qrd-facts"><div><dt>产品</dt><dd>未接入物料主数据</dd></div><div><dt>报价数量</dt><dd>未录入</dd></div><div><dt>报价单价</dt><dd>未录入</dd></div></dl></> : <><div className="qrd-cost"><span>成本参考</span><strong>未接入</strong><small>本页没有成本核算数据</small></div><dl className="qrd-facts"><div><dt>报价总额</dt><dd>未产生</dd></div><div><dt>成本参考</dt><dd>未产生</dd></div><div><dt>差额</dt><dd>无法计算</dd></div></dl><div className="qrd-note"><label htmlFor="qrd-review-note"><strong>审阅意见草稿</strong></label><textarea id="qrd-review-note" value={reviewNote} onChange={event=>setReviewNote(event.target.value)} rows={3} style={{display:"block",width:"100%",marginTop:8,boxSizing:"border-box"}}/><p>意见预览：{reviewNote.trim() || "尚未填写"}</p></div><div className="qrd-confirm"><strong>待确认</strong><p>成本依据和价格条件仍需审价岗位核对；本页只查看，不代审价。</p></div></>}<a className="qrd-link" href="#quote-entry">去报价编制页 →</a><small className="qrd-hint">报价编制页从空行开始填，本页审阅意见保留在本页。</small></section></div>
  </main>;
}
