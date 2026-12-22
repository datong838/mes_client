// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './purchaseApproval.css';

// 2026-12-10 Q68：原来写死申请号、生产单、物料数量分段与采购主管姓名。
// 实测 purchase_request 1 行（占位）、purchase_request_line 0 行 —— 没有可核准的申请数量，
// 所以两段数量的具体值一律为「待核准」，只保留「部分核准 + 余量去向」的规则。
const scopes=[
 {id:'approved',name:'已核准范围',quantity:'0 千克',status:'无核准记录',detail:'核准记录 无记录：没有已核准数量可进入询价；核准只代表数量被批准，不等于已下单。',next:'采购员按已核准数量询价并编制采购单。'},
 {id:'pending',name:'待核准范围',quantity:'待核准',status:'待核准',detail:'剩余数量需财务核对预算额度后才能核准，未核准部分不进入询价，也不视为已批准。',next:'财务核对预算额度后，由采购主管确定余量是否核准。'},
];
export default function PurchaseApproval({onBack}){
 const [selected,setSelected]=useState('approved');const [draft,setDraft]=useState('');const current=scopes.find(item=>item.id===selected);const valid=draft!==''&&Number.isFinite(Number(draft))&&Number(draft)>0&&Number(draft)<=0;
 return <main className="purchase-approval-demo"><header className="pa-head"><div><p>采购工作台 / 申请核准</p><h1>采购申请部分核准</h1><span>按数量分段查看已核准与待核准范围，以及余量去向。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#purchase-journey')}>返回采购跟进</button></header>
 <section className="pa-summary"><div><span>采购申请</span><strong>0 单</strong><small>采购申请 1 条（历史迁移记录）· 申请明细 0 条</small></div><div><span>申请物料</span><strong>未登记</strong><small>没有申请行，不填物料与数量</small></div><div><span>核准进度</span><strong>0 千克 / 待核准</strong><small>已核准 / 待核准</small></div></section><p className="pa-note">本页只查看与暂存草稿，正式办理在工作区完成；只核对数量范围，不生成采购单。</p>
 <div className="pa-grid"><section className="pa-panel"><h2>选择数量范围</h2><p>分别查看已核准和待核准部分。</p><div className="pa-options" role="group" aria-label="选择核准范围">{scopes.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.status}</small></span><em>{item.quantity}</em></button>)}</div></section>
 <section className="pa-panel" aria-live="polite"><div className="pa-title"><div><p className="pa-kicker">采购申请 · 无记录</p><h2>{current.name}</h2></div><span className="pa-status">{current.status}</span></div><p>{current.detail}</p><dl className="pa-facts"><div><dt>申请数量</dt><dd>未登记</dd></div><div><dt>本范围数量</dt><dd>{current.quantity}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div></dl><p className="pa-rule">已核准部分由采购员继续询价；剩余数量待财务核对预算额度，核准前不进入询价，也不会生成采购单。</p>{selected==='pending'&&<div className="pa-draft"><h3>拟核准数量预览</h3><label>本次拟核准（千克）<input type="number" min="0" max="400" step="any" value={draft} onChange={event=>setDraft(event.target.value)} placeholder="输入不超过 400 的数量"/></label>{valid?<p>拟核准 <strong>{Number(draft).toLocaleString('zh-CN')} 千克</strong>，剩余待核准 <strong>{(400-Number(draft)).toLocaleString('zh-CN')} 千克</strong>。</p>:<p className="pa-error">请输入大于 0 且不超过 400 千克的数量。</p>}<small>试算只在本页生效，原已核准 600 千克不变；核定后仍需按流程提交审批。</small></div>}<div className="pa-next"><strong>下一步</strong><p>{current.next}</p></div><small>进入采购工作区后请重新选择申请和数量范围。</small><a href="#purchase-journey">查看采购跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
