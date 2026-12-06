// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './invoiceHistoryDemo.css';

const stages=[
 {id:'apply',label:'开票申请',status:'资料待核',title:'查看开票申请',description:'销售提交客户、发货单与含税金额资料，财务核对后再办理开票。',facts:[['申请客户','华远型材'],['申请含税金额','¥11,300.00'],['适用税率','13%']],next:'财务核对客户、发货单与开票金额后办理开票。'},
 {id:'issued',label:'开票记录',status:'票面已登记',title:'查看原发票',description:'票面信息已登记（号码 FP-2026-018）；票据与实际收款分别核对，收款另行查看。',facts:[['发票号码','FP-2026-018'],['含税金额','¥11,300.00'],['适用税率','13%'],['收款情况','未登记']],next:'核对票面与结算资料；收款由出纳另行登记。'},
 {id:'red',label:'红冲记录',status:'未办理',title:'查看红冲资料',description:'客户退货后需核对原票与退货资料；红冲尚未办理，原票仍为有效票据。',facts:[['关联原票','FP-2026-018'],['退货资料','待核对'],['红冲状态','尚未办理']],next:'核对原票与退货资料后按实际流程办理，红冲未办理前原票不作废。'},
];
export default function InvoiceHistoryDemo(){
 const [selected,setSelected]=useState('apply');const current=stages.find(item=>item.id===selected);
 return <main className="ihd-page"><header className="ihd-header"><div><p>财务工作 / 发票跟进</p><h1>发票记录与后续处理</h1><span>分别核对开票申请、原票信息与红冲资料。</span></div><a href="#settlement-journey">返回结算跟进</a></header>
 <div className="ihd-notice">以下为本页业务资料，不开票、不审核、不付款；红冲记录不代表原票已作废。</div>
 <div className="ihd-notice ihd-assist-row"><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'red-flush-keeps-original'}}));}}>？助手提示</button><small>红冲不删原票 的多主题规则</small></div><div className="ihd-layout"><section className="ihd-card"><h2>选择查看内容</h2><p>各环节的资料和状态分别展示。</p><div className="ihd-list">{stages.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><strong>{item.label}</strong><span>{item.status}</span></button>)}</div></section>
 <section className="ihd-card ihd-detail" aria-live="polite"><div className="ihd-title"><div><p>发票跟进 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><p>{current.description}</p><h3>资料核对</h3><dl>{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><details className="ihd-record" key={selected}><summary>查看{current.label}详细资料</summary>{selected==='apply'?<dl><div><dt>申请内容</dt><dd>客户华远型材、发货单 FH-2026-018</dd></div><div><dt>申请金额</dt><dd>¥11,300.00</dd></div><div><dt>办理状态</dt><dd>资料待财务核对</dd></div></dl>:selected==='issued'?<dl><div><dt>原票号码</dt><dd>FP-2026-018</dd></div><div><dt>含税金额</dt><dd>¥11,300.00</dd></div><div><dt>收款状态</dt><dd>未登记</dd></div></dl>:<dl><div><dt>关联原票</dt><dd>FP-2026-018</dd></div><div><dt>退货依据</dt><dd>退货单 TH-2026-004 待核对</dd></div><div><dt>红冲办理</dt><dd>尚未办理 · 原票仍有效</dd></div></dl>}<p>红冲不删除原票：红冲办理后原票 FP-2026-018 与红字票 FP-2026-018-R 并列保留，原票标记已红冲、记录不覆盖。本页不开票、不红冲。</p></details><div className="ihd-next"><strong>下一步</strong><p>{current.next}</p><a href="#invoice-match-demo">查看发票核对 →</a></div><small>切换仅查看记录，不会带入工作区单据。</small></section></div></main>;
}
