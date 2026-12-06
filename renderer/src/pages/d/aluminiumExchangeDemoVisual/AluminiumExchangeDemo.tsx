// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './aluminiumExchangeDemo.css';

const stages = [
  {id:'out',label:'废铝交付',status:'已交付 · 待对方确认',title:'废铝交付交接',quantity:'1,000 千克',detail:'向转换供应商宏铝再生交付废铝 1,000 千克，交付单待对方签收确认。',next:'核对交付单、车次与供应商接收数量。'},
  {id:'return',label:'铝棒换回',status:'待核对',title:'铝棒换回与收货',quantity:'920 千克',detail:'换回 6063 铝棒 920 千克，收货单与来料检验需分别核对。',next:'核对换回数量、收货单及来料检验情况。'},
  {id:'difference',label:'差额与费用',status:'费用待核',title:'数量差额与费用',quantity:'80 千克',detail:'交付 1,000 千克、换回 920 千克，数量差额 80 千克，原因与费用待核。',next:'核对差额原因和供应商费用资料；换棒差额不等于已冲抵，不据此生成付款或成本。'},
];

const exchangeTodos=[
 {id:'hc021',no:'HC-2026-021',name:'废铝交付 · 宏铝再生',note:'交付单已开，待对方签收确认',amount:'交付 1,000 千克',amountNote:'待签收',owner:'仓储 林安',status:'待签收确认',tone:'warn'},
 {id:'hc024',no:'HC-2026-024',name:'铝棒换回与收货',note:'收货单与来料检验需分别核对',amount:'换回 920 千克',amountNote:'6063 铝棒',owner:'采购 郑昊',status:'待核对',tone:'warn'},
 {id:'hc027',no:'HC-2026-027',name:'数量差额与费用核对',note:'差额原因与供应商费用资料尚未核',amount:'差额 80 千克',amountNote:'费用待核',owner:'资金计划 周敏',status:'费用待核',tone:'info'},
];

export default function AluminiumExchangeDemo() {
  const [selected,setSelected] = useState('out');
  const [out,setOut] = useState('1000');const [returned,setReturned] = useState('920');
  const [active,setActive] = useState('hc021');
  const valid=[out,returned].every(value=>/^\d+(?:\.\d{1,2})?$/.test(value)&&Number(value)<=10000000);
  const difference=valid?(Math.round(Number(out)*100)-Math.round(Number(returned)*100))/100:0;
  const current = stages.find(item=>item.id===selected);
  const row = exchangeTodos.find(item=>item.id===active)||exchangeTodos[0];
  return <main className="aed-page">
    <header className="aed-header"><div><p>采购与供应 / 材料转换</p><h1>废铝换棒</h1><span>选择环节，查看交付、换回及待核事项。</span></div><a href="#subcontract-journey">返回委外跟进</a></header>
    <div className="aed-notice">本次查看只读对照资料；换棒差额不等于已冲抵，不产生付款、成本或库存变动。</div>
    <section className="ms-summary"><div><span>当前对象</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>数量 / 读数</span><strong>{row.amount}</strong><small>{row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>转换单 HC-2026-021</small></div><div><span>状态</span><strong>{row.status}</strong><small>待办 {exchangeTodos.length} 条</small></div></section>
    <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>我的转换待办</h2><p>交付、换回与差额费用各自独立判定。</p></div><span className="ms-count">{exchangeTodos.length} 条</span></header><div className="ms-table"><div className="ms-tr ms-th"><span>转换单编号</span><span>名称与说明</span><span>数量 / 读数</span><span>责任岗</span><span>状态</span></div>{exchangeTodos.map(item=><button type="button" key={item.id} className={`ms-tr${active===item.id?' is-active':''}`} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ms-no">{item.no}</span><span className="ms-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ms-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ms-owner">{item.owner}</span><span className={`ms-state is-${item.tone}`}>{item.status}</span></button>)}</div></section>
    <section className="aed-summary"><div><span>废铝交付</span><strong>1,000 千克</strong><small>宏铝再生 · 待签收确认</small></div><div><span>铝棒换回</span><strong>920 千克</strong><small>6063 铝棒 · 待核对</small></div><div><span>数量差额</span><strong>80 千克</strong><small>差额原因与费用待核</small></div></section>
    <div className="aed-layout"><section className="aed-card"><h2>转换环节</h2><p>选择一项查看交接与核对内容。</p><div className="aed-options" aria-label="转换环节">{stages.map((item,index)=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{String(index+1).padStart(2,'0')}　{item.label}</span><small>{item.status}</small></button>)}</div></section>
      <section className="aed-card aed-detail" aria-live="polite"><div className="aed-detail-head"><div><p className="aed-kicker">转换单 HC-2026-021 / {current.label}</p><h2>{current.title}</h2></div><span className="aed-status">{current.status}</span></div><div className="aed-value"><span>{current.id==='difference'?'数量差额':'本环节数量'}</span><strong>{current.quantity}</strong></div><p className="aed-description">{current.detail}</p>{selected==='difference'&&<section className="aed-draft"><h3>试算数量对照</h3><p>填写假设交付与换回数量，查看数量差额。</p><div className="aed-fields"><label>废铝交付（千克）<input type="number" min="0" max="10000000" step="0.01" value={out} onChange={event=>setOut(event.target.value)} /></label><label>铝棒换回（千克）<input type="number" min="0" max="10000000" step="0.01" value={returned} onChange={event=>setReturned(event.target.value)} /></label></div><div className="aed-result" role="status"><strong>数量对照预览</strong><p>{valid?(difference===0?'交付与换回数量相等':`${difference>0?'交付多于换回':'换回多于交付'} ${Math.abs(difference).toLocaleString('zh-CN',{maximumFractionDigits:2})} 千克`):'请输入有效的非负数量，最多两位小数。'}</p><small>仅作试算预览，差额原因需另行核对。</small></div></section>}<div className="aed-fee"><strong>费用资料待核</strong><p>供应商费用及差额原因尚未核对，本页不计算实际费用，也不视为已冲抵货款。</p></div><div className="aed-next"><h3>下一步</h3><p>{current.next}</p>{selected==='return'&&<><a href="#warehouse">查看收货工作区 →</a><a href="#inspection">查看来料检验 →</a></>}<a href="#material-conversion">查看材料转换工作区 →</a><small>各工作区不自动关联本单，进入后请重新选择单据或批次。</small></div></section></div>
    <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ms-notices"><li className="ms-notice is-danger"><strong>差额 ≠ 已冲抵</strong><p>HC-2026-027 的 80 千克差额只是数量对照；未经核对不冲抵货款，也不产生成本或付款。</p></li><li className="ms-notice is-warn"><strong>交付 ≠ 已签收</strong><p>废铝已交付不等于对方已接收；签收确认前不视为库存已出。</p></li><li className="ms-notice is-info"><strong>换回 ≠ 已入库</strong><p>换回 920 千克须经收货单与来料检验分别核对后，才谈入库与可用量。</p></li><li className="ms-notice is-warn"><strong>汇总不越权</strong><p>本页只显示企业层面获权转换资料；个人账户与他人往来不在此列。</p></li></ul></section>
  </main>;
}
