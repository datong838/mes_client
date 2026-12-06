// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './reportAmendDemo.css';

export default function ReportAmendDemo() {
  const [quantity,setQuantity] = useState('57');
  const [reason,setReason] = useState('复核后发现本次数量需调整。');
  const [preview,setPreview] = useState(null);
  const valid = quantity !== '' && Number.isInteger(Number(quantity)) && Number(quantity)>=0 && reason.trim();
  return <main className="rad-page">
    <header className="rad-header"><div><p>生产现场 / 报工更正</p><h1>查看报工更正草稿</h1><span>核对原记录，填写拟更正数量和原因后查看对照。</span></div><a href="#production-journey">返回生产跟进</a></header>
    <div className="rad-notice">不提交报工或执行真实交班；原记录原样保留，预览不会修改原记录或调整库存。</div>
    <section className="rad-summary"><div><span>生产单</span><strong>SC-2026-026</strong><small>6063 型材 · 挤压工序 · 一车间甲班</small></div><div><span>原报工数量</span><strong>60 支</strong><small>张师傅作业 · 原记录保留</small></div><div><span>当前状态</span><strong>更正草稿</strong><small>尚未提交</small></div></section>
    <div className="rad-layout"><section className="rad-card"><h2>填写拟更正内容</h2><p>输入复核后的拟更正数量，并说明原因。</p><div className="rad-fields"><label>拟更正数量 <span>（支）</span><input type="number" min="0" step="1" inputMode="numeric" value={quantity} onChange={event=>{setQuantity(event.target.value);setPreview(null);}} /></label><label>更正原因<textarea rows="4" maxLength="500" value={reason} onChange={event=>{setReason(event.target.value);setPreview(null);}} placeholder="填写需要更正的原因" /></label></div><button className="rad-primary" type="button" disabled={!valid} onClick={()=>setPreview({quantity:Number(quantity),reason:reason.trim()})}>预览更正对照</button>{!valid&&<p className="rad-hint">请输入不小于 0 的整数数量和更正原因。</p>}<div className="rad-history"><strong>原记录保留</strong><p>原报工 60 支不会因本页草稿而改变，原记录与更正草稿并列保留。</p></div></section>
      <section className="rad-card rad-preview" aria-live="polite"><div className="rad-preview-head"><div><p className="rad-kicker">生产单 SC-2026-026</p><h2>原记录与草稿</h2></div><span>未提交</span></div>{preview ? <><div className="rad-compare"><div><span>原报工数量</span><strong>60 支</strong><small>原记录</small></div><div><span>拟更正数量</span><strong>{preview.quantity} 支</strong><small>更正草稿</small></div></div><div className="rad-difference"><strong>数量变化</strong><p>{preview.quantity===60?'与原记录相同':`${preview.quantity>60?'增加':'减少'} ${Math.abs(preview.quantity-60)} 支`}</p><small>原记录保持不变，差额用于对照。</small></div><div className="rad-reason"><strong>更正原因</strong><p>{preview.reason}</p></div><p className="rad-hint">草稿用于核对，不代表更正已审批或生效。</p></> : <div className="rad-empty"><strong>填写后查看对照</strong><p>输入拟更正数量和原因，再点击“预览更正对照”。</p></div>}<a href="#reporting">查看报工工作区 →</a><small>进入工作区后请重新选择报工记录；页面不会自动带入。</small></section></div>
  </main>;
}
