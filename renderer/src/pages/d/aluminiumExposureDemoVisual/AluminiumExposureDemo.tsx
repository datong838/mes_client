// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './aluminiumExposureDemo.css';

const views = [
  {id:'demand',label:'采购需求',title:'查看预计采购需求',quantity:'100 吨',status:'数量待核 · 案例',detail:'对照期间预计需要采购 100 吨铝材，具体采购数量和时间仍需核对。',facts:[['需求期间','2026 年 12 月'],['物料','铝材 · 案例'],['数量依据','采购计划待核']]},
  {id:'coverage',label:'覆盖资料',title:'查看已有覆盖资料',quantity:'60 吨',status:'覆盖待核 · 案例',detail:'对照资料显示 60 吨覆盖意向，数量、期间和依据尚未确认。',facts:[['覆盖期间','2026 年 12 月 · 案例'],['覆盖数量','60 吨'],['资料状态','待核对']]},
];

const exposureTodos=[
 {id:'al018',no:'AL-2026-018',name:'12 月铝材采购需求',note:'需求数量与采购计划待核',amount:'需求 100 吨',amountNote:'2026 年 12 月',owner:'采购 郑昊',status:'数量待核',tone:'warn'},
 {id:'al021',no:'AL-2026-021',name:'12 月覆盖资料核对',note:'覆盖意向数量、期间与依据待确认',amount:'覆盖 60 吨',amountNote:'2026 年 12 月',owner:'经营 林安',status:'覆盖待核',tone:'warn'},
 {id:'al024',no:'AL-2026-024',name:'套保台账登记记录',note:'只做登记，不等于已成交',amount:'记录 60 吨',amountNote:'未成交',owner:'资金计划 周敏',status:'记录待核',tone:'info'},
];

export default function AluminiumExposureDemo() {
  const [selected,setSelected] = useState('demand');
  const [demand,setDemand] = useState('100');const [coverage,setCoverage] = useState('60');
  const [active,setActive] = useState('al018');
  const valid=[demand,coverage].every(value=>/^\d+(?:\.\d{1,2})?$/.test(value)&&Number(value)<=100000);
  const difference=valid?(Math.round(Number(demand)*100)-Math.round(Number(coverage)*100))/100:0;
  const current = views.find(item=>item.id===selected);
  const row = exposureTodos.find(item=>item.id===active)||exposureTodos[0];
  return <main className="aex-page">
    <header className="aex-header"><div><p>经营管理 / 铝价风险</p><h1>查看采购需求与覆盖</h1><span>分别核对预计需求和覆盖资料，查看待确认数量。</span></div><a href="#improvement-journey">返回经营改进跟进</a></header>
    <div className="aex-notice">本次查看与试算只做对照；不代表真实套保交易，也不确认风险敞口或下单。</div>
    <section className="ms-summary"><div><span>当前对象</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>数量 / 读数</span><strong>{row.amount}</strong><small>{row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>差额参考 {valid?`${Math.abs(difference).toLocaleString('zh-CN',{maximumFractionDigits:2})} 吨`:'待输入'}</small></div><div><span>状态</span><strong>{row.status}</strong><small>待核资料 {exposureTodos.length} 条</small></div></section>
    <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>我的铝价敞口待办</h2><p>需求、覆盖与套保台账各自独立判定。</p></div><span className="ms-count">{exposureTodos.length} 条</span></header><div className="ms-table"><div className="ms-tr ms-th"><span>资料编号</span><span>名称与说明</span><span>数量 / 读数</span><span>责任岗</span><span>状态</span></div>{exposureTodos.map(item=><button type="button" key={item.id} className={`ms-tr${active===item.id?' is-active':''}`} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ms-no">{item.no}</span><span className="ms-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ms-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ms-owner">{item.owner}</span><span className={`ms-state is-${item.tone}`}>{item.status}</span></button>)}</div></section>
    <div className="aex-layout"><section className="aex-card"><h2>选择查看内容</h2><p>需求和覆盖资料分别核对。</p><div className="aex-options" aria-label="铝价风险资料">{views.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.quantity} · {item.status}</small></button>)}</div><div className="aex-reminder"><strong>差额仅为对照</strong><p>需求、覆盖期间和数量均需核对，不能直接作为真实敞口。</p></div></section>
      <section className="aex-card aex-detail" aria-live="polite"><div className="aex-detail-head"><div><p className="aex-kicker">铝价风险 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><div className="aex-quantity"><span>对照数量</span><strong>{current.quantity}</strong><small>2026 年 12 月</small></div><p className="aex-description">{current.detail}</p><dl className="aex-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><section className="aex-draft"><h3>数量对照试算</h3><p>调整假设数量，比较需求与覆盖意向。</p><div className="aex-draft-fields"><label>预计需求（吨）<input type="number" min="0" max="100000" step="0.01" value={demand} onChange={event=>setDemand(event.target.value)} /></label><label>覆盖意向（吨）<input type="number" min="0" max="100000" step="0.01" value={coverage} onChange={event=>setCoverage(event.target.value)} /></label></div><div className="aex-draft-result" role="status"><strong>试算结果</strong><p>{valid ? (difference===0?'数量相等':`${difference>0?'需求多于覆盖':'覆盖多于需求'} ${Math.abs(difference).toLocaleString('zh-CN',{maximumFractionDigits:2})} 吨`) : '请输入有效的非负数量，最多两位小数。'}</p><small>仅为假设对照，不改变原始资料或确认风险敞口。</small></div></section><div className="aex-note"><strong>下一步核对</strong><p>采购与财务分别核对需求、覆盖资料和适用期间后再查看风险。</p></div><a className="aex-link" href="#price-risk-plan">查看价格风险工作区 →</a><small className="aex-hint">进入工作区后请重新选择资料，页面不会自动带入。</small></section></div>
    <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ms-notices"><li className="ms-notice is-danger"><strong>套保记录 ≠ 真实交易</strong><p>AL-2026-024 只是台账登记记录；不表示已成交或已交割，也不产生付款与库存变动。</p><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'hedge-record-not-trade'}}));}}>？助手提示</button></li><li className="ms-notice is-warn"><strong>试算 ≠ 敞口确认</strong><p>页面中的差额只由填写的两个假设数量得出，不构成已确认敞口或采购决定。</p></li><li className="ms-notice is-info"><strong>需求与覆盖分开</strong><p>需求 100 吨与覆盖 60 吨来自两份独立资料；覆盖意向未经核对前不视为已锁量。</p></li><li className="ms-notice is-warn"><strong>汇总不越权</strong><p>本页只列企业层面获权资料；个人交易与他人账户信息不在此显示。</p></li></ul></section>
  </main>;
}
