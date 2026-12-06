// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import './quoteReviewDemo.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';

export default function QuoteReviewDemo() {
  const [view,setView] = useWorkspaceState('quote-BJ-2026-053-review-view','quote');
  const [reviewNote,setReviewNote] = useWorkspaceState('quote-BJ-2026-053-review-note','请核对材料和运输费用后，再确认报价条件。');
  return <main className="qrd-page">
    <header className="qrd-header"><div><p>销售工作 / 报价审阅</p><h1>查看报价与审阅意见</h1><span>分别查看报价明细、成本参考和待确认事项。</span></div><a href="#sales-review-overview">返回销售协同</a></header>
    <div className="qrd-notice">本页报价与客户资料为本案例数据。</div>
    <section className="qrd-summary"><div><span>报价单</span><strong>BJ-2026-053</strong><small>华辰制造 · 报价待审</small></div><div><span>报价产品</span><strong>铝型材 A-01</strong><small>数量 10 吨</small></div><div><span>审阅状态</span><strong>待确认</strong><small>报价尚未发布</small></div></section>
    <div className="qrd-layout"><section className="qrd-card"><h2>选择查看内容</h2><p>报价和审阅意见分别查看。</p><div className="qrd-options" aria-label="报价查看视角"><button type="button" aria-pressed={view==='quote'} onClick={()=>setView('quote')}><span>报价明细</span><small>产品、数量和价格</small></button><button type="button" aria-pressed={view==='review'} onClick={()=>setView('review')}><span>审阅视角</span><small>成本参考与意见</small></button></div><div className="qrd-reminder"><strong>审阅待确认</strong><p>审阅意见尚未提交，报价未获批准。</p></div></section>
      <section className="qrd-card qrd-detail" aria-live="polite"><div className="qrd-detail-head"><div><p className="qrd-kicker">报价 BJ-2026-053 / {view==='quote'?'报价明细':'审阅视角'}</p><h2>{view==='quote'?'查看报价明细':'查看审阅意见'}</h2></div><span>待确认 · 未发布</span></div>{view==='quote' ? <><div className="qrd-price"><span>报价总额</span><strong>¥ 200,000</strong><small>人民币 · 10 吨 × ¥ 20,000 / 吨</small></div><dl className="qrd-facts"><div><dt>产品</dt><dd>铝型材 A-01</dd></div><div><dt>报价数量</dt><dd>10 吨</dd></div><div><dt>报价单价</dt><dd>¥ 20,000 / 吨</dd></div></dl></> : <><div className="qrd-cost"><span>成本参考 · 待核</span><strong>¥ 180,000</strong><small>本次审阅参考，不代表实际成本</small></div><dl className="qrd-facts"><div><dt>报价总额</dt><dd>¥ 200,000</dd></div><div><dt>成本参考</dt><dd>¥ 180,000</dd></div><div><dt>报价与成本差额</dt><dd>¥ 20,000</dd></div></dl><div className="qrd-note"><label htmlFor="qrd-review-note"><strong>审阅意见草稿</strong></label><textarea id="qrd-review-note" value={reviewNote} onChange={event=>setReviewNote(event.target.value)} rows={3} style={{display:"block",width:"100%",marginTop:8,boxSizing:"border-box"}}/><p>意见预览：{reviewNote.trim() || "尚未填写"}</p></div><div className="qrd-confirm"><strong>待确认</strong><p>成本依据和价格条件仍需审价岗位核对；查看不提交意见。</p></div></>}<a className="qrd-link" href="#quotation">查看报价编制案例 →</a><small className="qrd-hint">报价编制页使用另一张案例单，当前审阅意见保留在本页。</small></section></div>
  </main>;
}
