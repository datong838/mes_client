// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './purchaseRevisionDemo.css';

const prices = [
  {id:'original',label:'已生效原价',price:'¥ 18.50 / 千克',date:'2026 年 11 月 1 日起',status:'已生效',detail:'已到货批次与历史对账沿用原价 ¥ 18.50 / 千克，不随本次修订改变。'},
  {id:'draft',label:'拟调整草稿',price:'¥ 19.00 / 千克',date:'拟于 2026 年 12 月 1 日起',status:'待核对 · 未生效',detail:'拟调整价格只适用于 12 月 1 日及以后到货的批次；尚未提交审批，也未生效。'},
  {id:'notice',label:'供应商调价通知',price:'¥ 19.30 / 千克',date:'供应商 11 月 18 日提出 · 未确认',status:'未确认 · 不采用',detail:'供应商单方通知，采购与财务均未确认，不构成合同价格；未确认前不用于结算、开票或后续到货计价。'},
];

export default function PurchaseRevisionDemo() {
  const [selected,setSelected] = useState('original');
  const [price,setPrice] = useState('19.00');const [date,setDate] = useState('2026-12-01');
  const valid=/^\d+(?:\.\d{1,2})?$/.test(price)&&Number(price)>0&&Number(price)<=1000000;
  const difference=valid?(Math.round(Number(price)*100)-1850)/100:0;
  const current = prices.find(item=>item.id===selected);
  return <main className="pvr-page">
    <header className="pvr-header"><div><p>采购与供应 / 价格修订</p><h1>查看采购价格调整</h1><span>分别核对已生效原价、拟调整价格及未来适用日期。</span></div><a href="#purchase-journey">返回采购跟进</a></header>
    <div className="pvr-notice">以下为价格资料；本页只试算未来价格，不提交修订，也不改变已生效价格。</div>
    <section className="pvr-summary"><div><span>采购资料</span><strong>CG-2026-019</strong><small>价格版本 2 · 华源材料</small></div><div><span>物料</span><strong>6063 铝棒</strong><small>供应商：华源材料</small></div><div><span>当前关注</span><strong>未来价格待核</strong><small>采购主管与财务核对 · 已到货历史保留原价</small></div></section>
    <section className="pvr-note"><strong>修订与原单的关系</strong><p>原采购单 CG-2026-019 v1 已生效并继续执行，已到货批次仍按 v1 原价结算。本次修订只生成 v2 替代版本：v1 记录保留，原单不作废、不删除；v2 未确认前不得用于任何批次。</p><p className="pvr-assist-row"><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'revision-not-void'}}));}}>？助手提示</button><small>修订≠原单作废 的多主题规则</small></p></section>
    <div className="pvr-layout"><section className="pvr-card"><h2>选择价格资料</h2><p>查看原价和拟调整草稿。</p><div className="pvr-options" aria-label="价格资料">{prices.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.price}</small></button>)}</div><div className="pvr-history"><strong>已到货历史</strong><p>已到货批次按原价格结算，本页草稿不改变历史价格。</p></div></section>
      <section className="pvr-card pvr-detail" aria-live="polite"><div className="pvr-detail-head"><div><p className="pvr-kicker">6063 铝棒 / {current.label}</p><h2>{current.label}</h2></div><span>{current.status}</span></div><div className="pvr-price"><span>含税单价</span><strong>{current.price}</strong></div><dl className="pvr-facts"><div><dt>适用日期</dt><dd>{current.date}</dd></div><div><dt>资料状态</dt><dd>{current.status}</dd></div></dl>{selected==='draft'&&<section className="pvr-draft"><h3>试填未来价格</h3><p>修改草稿，查看与原价 ¥ 18.50 / 千克的差异。</p><div className="pvr-fields"><label>拟调整含税单价（¥ / 千克）<input type="number" min="0.01" max="1000000" step="0.01" value={price} onChange={event=>setPrice(event.target.value)} /></label><label>拟适用日期<input type="date" value={date} onChange={event=>setDate(event.target.value)} /></label></div><div className="pvr-draft-result" role="status"><strong>价格草稿预览</strong><p>{valid ? (difference===0?'与原价相同':`${difference>0?'较原价上调':'较原价下调'} ¥ ${Math.abs(difference).toFixed(2)} / 千克`) : '请输入大于零、最多两位小数的单价。'}</p><small>拟适用日期：{date||'未填写'}；原价格及已到货历史不变，草稿未提交审批。</small></div></section>}<div className="pvr-note"><strong>核对说明</strong><p>{current.detail}</p></div><a className="pvr-link" href="#purchase-order">查看采购单工作区 →</a><small className="pvr-hint">进入工作区后请重新选择采购单，页面不会自动带入。</small></section></div>
  </main>;
}
