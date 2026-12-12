// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10 Q68：原来写死两期计划 JZ-2026-11（收 300,000 / 付 240,000 / 已收 240,000 / 已付 150,000 / 陈启）
// 与 JZ-2026-12（260,000 / 290,000），加 PL-2026-1101～1205 五条明细和瑞和铝业 / 南山铝业 / 精工外协 / 顺达物流。
// 实测 fund_plan 0 行、fund_plan_allocation 0 行、payment 0 行 → 一份资金计划都没编制过。
// 可核对真资料：老库客户往来余额 temp_yfkqc 844 行 / 136 个客户 / 合计 6,373.18 万元。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../financeTaskRouteVisual/reviewShell.css';

const money=value=>Number(value||0).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtN=(v)=>Number(v||0).toLocaleString('zh-CN');
const EMPTY={plans:0,allocations:0,payments:0,ledgerRows:0,ledgerCustomers:0,ledgerTotal:'0'};
const buildPeriods=(s)=>({
 nov:{name:'2026 年 11 月',code:'未编制',version:'无版本',status:'未编制',tone:'wait',incoming:0,outgoing:0,actualIn:0,actualOut:0,owner:'资金主管（未分配）',items:[],hasPlan:false},
 dec:{name:'2026 年 12 月',code:'未编制',version:'无版本',status:'未编制',tone:'wait',incoming:0,outgoing:0,actualIn:0,actualOut:0,owner:'资金主管（未分配）',items:[],hasPlan:false},
});
export default function FundPlanPreview(){
 const [summary,setSummary]=useState(EMPTY),[loadErr,setLoadErr]=useState('');
 useEffect(()=>{let alive=true;fetch('/api/tnet/page/fund-plan-preview-reality',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setSummary({...EMPTY,...(d?.summary||{})});})
   .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
  return()=>{alive=false;};},[]);
 const periods=buildPeriods(summary);
 const [selected,setSelected]=useWorkspaceState('fund-plan-preview-selected','nov');
 const item=periods[selected]||periods.nov;
 const gap=item.incoming-item.outgoing;
 const actualGap=item.actualIn-item.actualOut;
 const anyPlan=summary.plans>0;
 return <main className="rv">
  <header className="rv-top"><div><p className="rv-kicker">经营工作台 / 资金计划</p><h1>期间资金计划</h1><p>计划收付与实际收付并列查看，计划金额不代表实际到账或付款。</p></div><a className="rv-back" href="#cash-forecast-review-demo">查看资金预测审阅</a></header>

  <div className="rv-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:10}}>
   <div className="rv-stat"><span>资金计划</span><strong>{loadErr?'读取失败':`${fmtN(summary.plans)} 份`}</strong><small>{loadErr?loadErr:`分摊 ${fmtN(summary.allocations)} 行 · 收款 ${fmtN(summary.payments)} 笔`}</small></div>
   <div className="rv-stat"><span>预计收款 / 付款</span><strong>{anyPlan?'见计划':'未编制'}</strong><small>计划金额须由计划单产生，不在页面臆造</small></div>
   <div className="rv-stat"><span>客户往来余额</span><strong>¥ {money(summary.ledgerTotal)}</strong><small>{fmtN(summary.ledgerRows)} 行 · {fmtN(summary.ledgerCustomers)} 个客户（老库 temp_yfkqc）</small></div>
   <div className="rv-stat"><span>计划差额</span><strong>{anyPlan?`${gap>=0?'+':'-'} ¥ ${money(Math.abs(gap))}`:'—'}</strong><small>当前期间 {item.name} · {item.status}</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>期间资金计划</h2>
    <p>选择期间查看计划与实际，两期分别核算。</p>
    <div className="rv-scroll"><table className="rv-table"><thead><tr><th>期间</th><th>预计收款</th><th>预计付款</th><th>计划差额</th><th>状态</th></tr></thead><tbody>
     {Object.entries(periods).map(([key,value])=><tr key={key}><td><button type="button" className="rv-btn" style={{minHeight:30,padding:'4px 9px'}} aria-pressed={selected===key} onClick={()=>setSelected(key)}>{value.name}</button></td><td>{value.hasPlan?`¥ ${money(value.incoming)}`:'未编制'}</td><td>{value.hasPlan?`¥ ${money(value.outgoing)}`:'未编制'}</td><td>{value.hasPlan?`${value.incoming-value.outgoing>=0?'+':'-'} ¥ ${money(Math.abs(value.incoming-value.outgoing))}`:'—'}</td><td><span className={'rv-tag '+(value.tone||'')}>{value.status}</span></td></tr>)}
    </tbody></table></div>
    <div className="rv-note warn" style={{marginTop:11}}><strong>草稿 ≠ 发布</strong> 草稿版本仅用于内部推演；发布前不得据此对外承诺回款或安排付款。</div>
    <div className="rv-exception">
     <article className="warn"><strong>计划差额为正 ≠ 可加急付款</strong>单笔付款仍以到期日与审批为准，计划差额只反映期间汇总口径。</article>
     <article className="stop"><strong>计划 ≠ 实际</strong>未取得银行回单的到账与付款不计入实际；实际差额不替代计划差额，也不冲抵应收。</article>
     <article className="ok"><strong>期间独立核算</strong>两期计划分别核算，跨期项目按所属期间列示，不跨期合并。</article>
    </div>
   </section>

   <section className="rv-card" aria-live="polite">
    <h2>{item.name} · 计划与实际</h2>
    <p>{item.hasPlan?`${item.name}共 ${item.items.length} 项收付计划，实际结果以银行回单与单据为准。`:`${item.name}没有编制资金计划：fund_plan 0 份，收付明细 0 条。`}</p>
    {item.items.length?<div className="rv-scroll"><table className="rv-table"><thead><tr><th>类别</th><th>计划编号</th><th>对象与金额</th><th>实际</th></tr></thead><tbody>
     {item.items.map(([kind,code,detail,actual])=><tr key={code}><td>{kind}</td><td>{code}</td><td>{detail}</td><td>{actual}</td></tr>)}
    </tbody></table></div>:<p className="rv-note" role="status">没有计划明细可列；客户往来余额 {fmtN(summary.ledgerRows)} 行（合计 ¥ {money(summary.ledgerTotal)}）可作为编制参考，但它不是资金计划。</p>}
    <dl className="rv-facts" style={{marginTop:10}}>
     <div><dt>计划编号</dt><dd>{item.hasPlan?`${item.code} · ${item.version}`:'未编制'}</dd></div>
     <div><dt>所属期间</dt><dd>{item.name}</dd></div>
     <div><dt>责任岗</dt><dd>{item.owner}</dd></div>
     <div><dt>计划状态</dt><dd>{item.status}</dd></div>
     <div><dt>计划差额</dt><dd>{item.hasPlan?`${gap>=0?'+':'-'} ¥ ${money(Math.abs(gap))}`:'未编制'}</dd></div>
     <div><dt>实际差额</dt><dd>尚未发生实际收付</dd></div>
     <div><dt>差异说明</dt><dd>无计划即无差异可算；先编制计划再比较。</dd></div>
    </dl>
    <p className="rv-note" style={{marginTop:10}}>本页不发起付款、不登记收款；实际金额以银行回单为准。</p>
    <div className="rv-links"><a href="#receivable-preview">应收跟进 →</a><a href="#payments">收付款工作区 →</a></div>
   </section>
  </div>
 </main>;
}
