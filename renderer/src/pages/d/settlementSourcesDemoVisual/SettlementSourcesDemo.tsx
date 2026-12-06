// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './settlementSourcesDemo.css';

const sources = [
  {id:'sales',label:'销售来源',number:'XS-2026-018',party:'华辰制造',amount:'¥666,700.00',basis:'发货单 FH-2026-018 与结算单 JS-2026-018（增值税 13%）',check:'核对客户、发货数量 20 吨与含税结算金额。',direction:'应收金额'},
  {id:'purchase',label:'采购来源',number:'CG-2026-026',party:'华源材料',amount:'¥21,850.00',basis:'采购单 CG-2026-026 与到货验收单（增值税 13%）',check:'核对供应商、到货数量与含税采购单价。',direction:'应付金额'},
  {id:'transport',label:'运输来源',number:'YS-2026-016',party:'顺达物流',amount:'¥3,600.00',basis:'运单 YS-2026-016 与运输交接单（增值税 9%）',check:'核对运单、运输费用与交接签收记录。',direction:'应付金额'},
];
const related={sales:{points:['核对客户华辰制造、发货单 FH-2026-018 与结算单 JS-2026-018 的金额。','确认应收 ¥666,700.00 与已登记收款的差额，未收部分另行核销。'],href:'#order-settlement-demo',action:'查看分批结算来源'},purchase:{points:['核对供应商华源材料、到货验收数量与含税单价。','确认应付 ¥21,850.00 与已付款记录，付款由出纳另行办理。'],href:'#purchase-delivery-demo',action:'查看采购到货核对'},transport:{points:['核对运单 YS-2026-016 与交接签收记录。','确认运输费用 ¥3,600.00（税率 9%）与实际承运趟次。'],href:'#transport-delivery',action:'查看运输交付工作区'}};

export default function SettlementSourcesDemo() {
  const [selected,setSelected] = useState('sales');
  const current = sources.find(item=>item.id===selected);
  return <main className="ssd-page">
    <header className="ssd-header"><div><p>财务结算 / 来源核对</p><h1>多来源结算资料核对</h1><span>销售、采购、运输三类来源分别核对，不合并计算。</span></div><a href="#settlement-journey">返回结算跟进</a></header>
    <div className="ssd-notice">以下为本页业务资料，不开票、不审核、不付款；三项来源金额口径不同，不合并计算。</div>
    <section className="ssd-summary"><div><span>核对范围</span><strong>结算来源核对</strong><small>销售、采购、运输</small></div><div><span>来源笔数</span><strong>3 项</strong><small>分别核对、不合并计算</small></div><div><span>收付款状态</span><strong>需另行核对</strong><small>应收应付金额不等于已收已付</small></div></section>
    <div className="ssd-layout"><section className="ssd-card"><h2>选择业务来源</h2><p>三类来源分别核对，金额不合并。</p><div className="ssd-options" aria-label="结算业务来源">{sources.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.number} · {item.direction}</small></button>)}</div></section>
      <section className="ssd-card ssd-detail" aria-live="polite"><div className="ssd-detail-head"><div><p className="ssd-kicker">结算来源 / {current.number}</p><h2>{current.label}</h2></div><span>待核对</span></div><div className="ssd-amount"><span>{current.direction}</span><strong>{current.amount}</strong><small>人民币 · 含税口径，未扣已收或已付</small></div><dl className="ssd-facts"><div><dt>往来方</dt><dd>{current.party}</dd></div><div><dt>金额性质</dt><dd>{current.direction}</dd></div><div><dt>核对依据</dt><dd>{current.basis}</dd></div><div><dt>待核事项</dt><dd>{current.check}</dd></div><div><dt>当前经办</dt><dd>结算会计 · 待复核</dd></div></dl><details className="ssd-check" key={current.id}><summary>查看{current.label}核对明细</summary><ul>{related[current.id].points.map(point=><li key={point}>{point}</li>)}</ul></details><div className="ssd-note"><strong>收付款另行核对</strong><p>本页仅展示参考资料，不代表结算完成或资金已收付。</p></div><div className="ssd-links"><a className="ssd-link" href={related[current.id].href}>{related[current.id].action} →</a><a className="ssd-link" href="#finance">查看财务工作区 →</a></div><small className="ssd-hint">进入后请重新选择单据，不自动带入。</small></section></div>
  </main>;
}
