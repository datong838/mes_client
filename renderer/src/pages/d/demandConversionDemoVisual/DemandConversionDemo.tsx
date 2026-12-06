// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './demandConversionDemo.css';
import {forecastDemandReviewSample as forecast} from '../../../components/visualShared/forecastDemandReviewSample';

const available=forecast.quantity-forecast.converted;

export default function DemandConversionDemo(){
 const [quantity,setQuantity]=useState('80'),[preview,setPreview]=useState(true),[delivery,setDelivery]=useState('');const value=Number(quantity),valid=quantity.trim()!==''&&Number.isInteger(value)&&value>0&&value<=available;
 return <main className="demand-conversion-demo"><header className="dc-head"><div><p>销售工作台 / 预测需求</p><h1>预测需求转订单准备</h1><span>查看 {forecast.id} 需求 {forecast.quantity} 支、已转 {forecast.converted} 支与本次拟转安排，准备客户确认。</span></div><a href="#sales-demand-demo">返回客户需求池</a></header>
 <section className="dc-summary"><div><span>预测需求</span><strong>{forecast.id}</strong><small>{forecast.customer} · {forecast.product}</small></div><div><span>需求数量</span><strong>{forecast.quantity} 支</strong><small>预测需求单 · 分批转单</small></div><div><span>已转 / 可继续安排</span><strong>{forecast.converted} 支 / {available} 支</strong><small>数量需按实际资料另核</small></div></section><p className="dc-note">办理边界，不提交真实业务。</p>
 <div className="dc-grid"><section className="dc-panel"><h2>填写拟转数量</h2><p>该需求单尚可继续安排 {available} 支，请填写本次拟转数量。</p><label className="dc-field">拟转数量（支）<input type="number" min="1" max={available} value={quantity} onChange={event=>{setQuantity(event.target.value);setPreview(false);}}/></label><label className="dc-field">拟交期<input type="date" value={delivery} onChange={event=>{setDelivery(event.target.value);setPreview(false);}}/></label><button className="dc-primary" type="button" onClick={()=>setPreview(true)}>预览拟转安排</button>{preview&&!valid&&<div className="dc-warning" role="alert">请输入 1 至 {available} 的整数数量。</div>}<div className="dc-check"><strong>客户确认待办</strong><p>销售跟单需与客户核对本次产品、数量和交期。</p></div></section>
 <section className="dc-panel" aria-live="polite"><h2>拟转安排预览</h2>{preview&&valid?<><p>请核对拟转范围，后续仍需客户确认。</p><dl className="dc-facts"><div><dt>客户</dt><dd>{forecast.customer}</dd></div><div><dt>产品</dt><dd>{forecast.product}</dd></div><div><dt>需求单</dt><dd>{forecast.id}</dd></div><div><dt>需求数量</dt><dd>{forecast.quantity} 支</dd></div><div><dt>已转数量</dt><dd>{forecast.converted} 支</dd></div><div><dt>拟交期</dt><dd>{delivery||'待确认'}</dd></div><div><dt>本次拟转</dt><dd>{value} 支</dd></div><div><dt>拟转后可继续安排</dt><dd>{available-value} 支</dd></div></dl><div className="dc-next"><strong>下一步</strong><p>销售跟单与客户确认本次数量和交期后，再按实际流程办理。</p></div><small>此处仅作预览，不形成订单。</small></>:<div className="dc-empty"><strong>尚无拟转预览</strong><p>填写数量后点击“预览拟转安排”。</p></div>}</section></div></main>;
}
