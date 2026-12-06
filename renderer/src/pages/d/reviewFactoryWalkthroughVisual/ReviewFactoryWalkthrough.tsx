// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './reviewFactoryWalkthrough.css';

const stages = [
  {id:'purchase',label:'采购跟进',role:'采购员',title:'核对采购与到货安排',detail:'查看采购单、供应商和到货安排，准备与仓储交接。',facts:['采购数量与交期','供应商反馈','到货安排'],href:'#purchase-journey',action:'进入采购跟进'},
  {id:'receiving',label:'仓储收货',role:'收货员 / 仓管',title:'查看来料收货',detail:'以收货批次 SH-2026-016 为线索，查看物料与到货数量。',facts:['收货单和批次','6063 铝棒','到货数量与包装'],href:'#mobile-receiving',action:'进入到货收货'},
  {id:'quality',label:'来料检验',role:'检验员 / 质量负责人',title:'查看检验与质量处置',detail:'查看来料批次的检验任务、质量资料和待处理情况。',facts:['检验批次','检验标准与记录','质量处置情况'],href:'#quality-journey',action:'进入质量跟进'},
  {id:'production',label:'生产现场',role:'班组长 / 现场人员',title:'查看生产任务与工序',detail:'查看生产单、工序、设备及现场交接提示。',facts:['生产任务和数量','设备与班组','现场准备及交接'],href:'#shop-floor',action:'进入现场任务'},
  {id:'delivery',label:'仓储交付',role:'仓管 / 发货员',title:'查看库存与交付',detail:'查看库存、发货和运输环节，核对各自页面的单据。',facts:['库存与批次','发货安排','运输和签收'],href:'#warehouse-journey',action:'进入库存与交付'},
];
const examples = {
  purchase:['采购报价对比','#purchase-quote-compare-demo'],
  receiving:['移动收货预览','#warehouse-mobile-receiving-demo'],
  quality:['质量工作路线','#quality-task-route'],
  production:['现场生产跟进','#production-journey'],
  delivery:['移动拣货预览','#mobile-pick-demo'],
};

export default function ReviewFactoryWalkthrough() {
  const [selected,setSelected] = useState('purchase');
  const current = stages.find(item=>item.id===selected);
  return <main className="rfw-page">
    <header className="rfw-header"><div><p>业务路线 / 工厂业务路线</p><h1>从来料到现场与交付</h1><span>按岗位查看采购、收货、检验、生产和仓储页面。</span></div><a href="#review-walkthrough">返回业务路线</a></header>
    <div className="rfw-notice">本路线以 SH-2026-016 作为来料查看线索；各画面为独立对照，进入后需重新选择单据，不表示数据已全链连通。</div>
    <section className="rfw-summary"><div><span>业务线索</span><strong>SH-2026-016</strong><small>6063 铝棒 · 来料对照</small></div><div><span>参与岗位</span><strong>采购、仓储、质量、现场</strong><small>按各自页面查看</small></div><div><span>查看方式</span><strong>逐环节进入</strong><small>单据需在各页面重新选择</small></div></section>
    <div className="rfw-layout"><section className="rfw-card"><h2>业务环节</h2><p>选择岗位环节查看重点。</p><div className="rfw-options" aria-label="业务环节">{stages.map((item,index)=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{String(index+1).padStart(2,'0')}　{item.label}</span><small>{item.role}</small></button>)}</div></section>
      <section className="rfw-card rfw-detail" aria-live="polite"><div className="rfw-detail-head"><div><p className="rfw-kicker">{current.label} / {current.role}</p><h2>{current.title}</h2></div><span>页面查看</span></div><p className="rfw-description">{current.detail}</p><h3>查看重点</h3><ul>{current.facts.map(item=><li key={item}>{item}</li>)}</ul><div className="rfw-next"><strong>进入后请重新选择单据</strong><p>当前路线不会向目标页面自动带入批次或生产单。</p><a href={current.href}>{current.action} →</a><p><a href={examples[current.id][1]}>{examples[current.id][0]} →</a></p></div></section></div>
  </main>;
}
