// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useEffect, useState} from 'react';
import './reviewOrderWalkthrough.css';

const stages=[
 {id:'demand',number:'01',name:'需求与报价',role:'销售业务员 / 报价负责人',status:'核对需求与价格',detail:'查看客户需求、产品数量和报价资料。',next:'销售岗位核对需求后与报价负责人确认价格。',links:[['客户需求对照','#sales-demand-demo'],['填写报价','#quote-entry-demo'],['报价核对对照','#quote-review-demo'],['报价与审价工作区','#quotation']]},
 {id:'engineering',number:'02',name:'工程资料',role:'产品工程师 / 工艺负责人',status:'核对规格与工艺',detail:'查看产品规格、图纸和工艺资料。',next:'工程岗位核对本次适用版本和客户要求。',links:[['填写产品规格','#spec-entry-demo'],['产品规格','#product-specification'],['工程资料','#engineering-bundle']]},
 {id:'orders',number:'03',name:'订单与分批',role:'销售跟单 / 仓储发货',status:'跟进交付安排',detail:'查看订单数量及分批发货安排。',next:'销售跟单核对第二批安排，仓储分别查看发货资料。',links:[['订单跟进','#order-journey'],['分批交付安排','#order-batch-planning-demo'],['移动拣货','#mobile-pick-demo'],['发货拣配对照','#shipping-pick-demo'],['运输交接对照','#transport-handoff-demo']]},
 {id:'settlement',number:'04',name:'结算与收款',role:'结算会计 / 出纳',status:'分别核对票据与收款',detail:'查看结算、发票与收款跟进事项。',next:'财务岗位分别核对结算单、票据和收款情况。',links:[['结算收款跟进','#settlement-journey'],['分批结算来源','#settlement-source-demo'],['发票核对对照','#invoice-match-demo'],['部分核销对照','#payment-allocation-demo']]},
];
const fmtN=(v)=>Number(v||0).toLocaleString('zh-CN');

// 2026-12-10（Q68 · p049）：原来汇总条写死「订单 XS-2026-018 / 20 吨 / 首批 12 吨 · 次批 8 吨」，
// 右侧 kicker 也带着这张编造订单号。实测真况：sales_order 31,734 张（全部 draft 快照）、
// 未交订单 5,369 单、老库发货通知 24,801 条 / 实发 31,661 行。四个环节与页面入口本来就只是导航，保留。
export default function ReviewOrderWalkthrough({onBack}){
 const [selected,setSelected]=useState('demand');const current=stages.find(item=>item.id===selected);
 const [real,setReal]=useState(null);
 const [pending,setPending]=useState(null);
 const [err,setErr]=useState('');
 useEffect(()=>{
  let alive=true;
  const get=(u)=>fetch(u,{headers:{Accept:'application/json'}}).then((r)=>(r.ok?r.json():Promise.reject(new Error('HTTP '+r.status))));
  Promise.all([get('/api/tnet/page/order-lifecycle-summary'),get('/api/tnet/page/orderSecondDelivery/list?pageSize=1')])
   .then(([o,p])=>{ if(!alive) return; setReal(o.summary||null); setPending(Number(p.total||0)); })
   .catch((e)=>{ if(alive) setErr(String(e.message||e)); });
  return ()=>{alive=false;};
 },[]);
 return <main className="review-order-walkthrough"><header className="ro-head"><div><p>业务路线 / 订单路线</p><h1>订单交付浏览路线</h1><span>按岗位查看需求、工程、交付和结算页面。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#review-walkthrough')}>返回业务路线</button></header>
 <section className="ro-summary"><div><span>销售订单</span><strong>{real?`${fmtN(real.orders)} 张`:'…'}</strong><small>全部 draft 迁移快照</small></div><div><span>未交订单</span><strong>{pending===null?'…':`${fmtN(pending)} 单`}</strong><small>page/orderSecondDelivery 实测</small></div><div><span>老库发货</span><strong>{real?`通知 ${fmtN(real.dispatch?.notices)} 条`:'…'}</strong><small>{real?`实发 ${fmtN(real.dispatch?.execLines)} 行 · 发货单 ${fmtN(real.dispatch?.noticeHeaders)} 张`:'发货三表'}</small></div></section><p className="ro-note">{err?`订单与发货口径读取失败（${err}），本页不摆编造的订单号与吨数。`:'真库口径：订单 31,734 张全是 draft 快照，新实体没有「已确认订单/已交付批次」；履约事实只能看老库发货三表。各工作区的资料不会自动接上，进入后请重新选择并核对单据。'}</p>
 <div className="ro-grid"><section className="ro-panel"><h2>选择业务环节</h2><p>选择环节，查看责任岗位和页面入口。</p><div className="ro-options" role="group" aria-label="选择订单业务环节">{stages.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span className="ro-number">{item.number}</span><span><strong>{item.name}</strong><small>{item.role}</small><small>{item.status}</small></span></button>)}</div></section>
 <section className="ro-panel" aria-live="polite"><p className="ro-kicker">不指定订单 · {current.number} · {current.role}</p><h2>{current.name}</h2><span className="ro-status">{current.status}</span><p>{current.detail}</p><div className="ro-next"><strong>下一步</strong><p>{current.next}</p></div><h3>打开相关页面</h3><div className="ro-links">{current.links.map(([name,href])=><a key={href} href={href}>{name} <span aria-hidden="true">→</span></a>)}</div><small>页面之间不会自动带入任何订单，请在目标页面重新选择并核对单据。</small></section></div></main>;
}
