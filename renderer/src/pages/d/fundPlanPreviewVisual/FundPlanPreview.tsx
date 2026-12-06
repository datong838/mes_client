// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../financeTaskRouteVisual/reviewShell.css';

const periods={
 nov:{name:'2026 年 11 月',code:'JZ-2026-11',version:'第 3 版',status:'已审阅',tone:'done',incoming:300000,outgoing:240000,
  actualIn:240000,actualOut:150000,owner:'资金主管 · 陈启',
  items:[['客户回款','PL-2026-1101','华辰制造 180,000.00 · 11-10','已到账 120,000.00'],['客户回款','PL-2026-1102','瑞和铝业 120,000.00 · 11-25','待回款'],['原料付款','PL-2026-1113','南山铝业 150,000.00 · 11-14','已付 86,400.00'],['加工费','PL-2026-1114','精工外协 60,000.00 · 11-20','待付'],['运费','PL-2026-1115','顺达物流 30,000.00 · 11-28','待付']]},
 dec:{name:'2026 年 12 月',code:'JZ-2026-12',version:'第 2 版',status:'草稿',tone:'wait',incoming:260000,outgoing:290000,
  actualIn:0,actualOut:0,owner:'资金主管 · 陈启',
  items:[['客户回款','PL-2026-1201','华辰制造 160,000.00 · 12-10','计划'],['客户回款','PL-2026-1202','瑞和铝业 100,000.00 · 12-25','计划'],['原料付款','PL-2026-1203','南山铝业 180,000.00 · 12-05','计划'],['加工费','PL-2026-1204','精工外协 80,000.00 · 12-18','计划'],['运费','PL-2026-1205','顺达物流 30,000.00 · 12-28','计划']]},
};
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function FundPlanPreview(){
 const [selected,setSelected]=useWorkspaceState('fund-plan-preview-selected','nov');
 const item=periods[selected]||periods.nov;
 const gap=item.incoming-item.outgoing;
 const actualGap=item.actualIn-item.actualOut;
 return <main className="rv">
  <header className="rv-top"><div><p className="rv-kicker">经营工作台 / 资金计划</p><h1>期间资金计划</h1><p>计划收付与实际收付并列查看，计划金额不代表实际到账或付款。</p></div><a className="rv-back" href="#cash-forecast-review-demo">查看资金预测审阅</a></header>

  <div className="rv-stats">
   <div className="rv-stat"><span>计划版本</span><strong>{item.code}</strong><small>{item.name} · {item.version}</small></div>
   <div className="rv-stat"><span>预计收款</span><strong>¥ {money(item.incoming)}</strong><small>已到账 ¥ {money(item.actualIn)}</small></div>
   <div className="rv-stat"><span>预计付款</span><strong>¥ {money(item.outgoing)}</strong><small>已付款 ¥ {money(item.actualOut)}</small></div>
   <div className="rv-stat"><span>计划差额</span><strong>{gap>=0?'+':'-'} ¥ {money(Math.abs(gap))}</strong><small>{item.status} · 责任岗 {item.owner}</small></div>
  </div>

  <div className="rv-cols">
   <section className="rv-card">
    <h2>期间资金计划</h2>
    <p>选择期间查看计划与实际，两期分别核算。</p>
    <div className="rv-scroll"><table className="rv-table"><thead><tr><th>期间</th><th>预计收款</th><th>预计付款</th><th>计划差额</th><th>状态</th></tr></thead><tbody>
     {Object.entries(periods).map(([key,value])=><tr key={key}><td><button type="button" className="rv-btn" style={{minHeight:30,padding:'4px 9px'}} aria-pressed={selected===key} onClick={()=>setSelected(key)}>{value.name}</button></td><td>¥ {money(value.incoming)}</td><td>¥ {money(value.outgoing)}</td><td>{value.incoming-value.outgoing>=0?'+':'-'} ¥ {money(Math.abs(value.incoming-value.outgoing))}</td><td><span className={'rv-tag '+(value.tone||'')}>{value.status}</span></td></tr>)}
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
    <p>{item.name}共 5 项收付计划，实际结果以银行回单与单据为准。</p>
    <div className="rv-scroll"><table className="rv-table"><thead><tr><th>类别</th><th>计划编号</th><th>对象与金额</th><th>实际</th></tr></thead><tbody>
     {item.items.map(([kind,code,detail,actual])=><tr key={code}><td>{kind}</td><td>{code}</td><td>{detail}</td><td>{actual}</td></tr>)}
    </tbody></table></div>
    <dl className="rv-facts" style={{marginTop:10}}>
     <div><dt>计划编号</dt><dd>{item.code} · {item.version}</dd></div>
     <div><dt>所属期间</dt><dd>{item.name}</dd></div>
     <div><dt>责任岗</dt><dd>{item.owner}</dd></div>
     <div><dt>计划状态</dt><dd>{item.status}</dd></div>
     <div><dt>计划差额</dt><dd>{gap>=0?'+':'-'} ¥ {money(Math.abs(gap))}</dd></div>
     <div><dt>实际差额</dt><dd>{item.actualIn||item.actualOut?(actualGap>=0?'+':'-')+' ¥ '+money(Math.abs(actualGap)):'尚未发生实际收付'}</dd></div>
     <div><dt>差异说明</dt><dd>{selected==='nov'?'客户回款较计划少 60,000.00 元，付款尚有 2 笔待执行。':'计划尚未执行，实际数为 0。'}</dd></div>
    </dl>
    <div className="rv-note">{selected==='nov'?'实际差额不能替代计划差额；未到账部分继续按应收跟进。':'计划差额为负表示期末资金缺口，需提前安排。'}</div>
    <p className="rv-note" style={{marginTop:10}}>本页不发起付款、不登记收款；实际金额以银行回单为准。</p>
    <div className="rv-links"><a href="#receivable-preview">应收跟进 →</a><a href="#payments">收付款工作区 →</a></div>
   </section>
  </div>
 </main>;
}
