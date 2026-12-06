// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './subcontractMaterialsDemo.css';

const stages = [
  {id:'issue',label:'供出记录',quantity:'100 卷',status:'交接待核',detail:'向明远加工供出包装膜 100 卷，由对方在外保管。',check:'核对供出单、数量及加工方签收资料。',role:'仓管 / 采购员'},
  {id:'consume',label:'耗用记录',quantity:'70 卷',status:'耗用待核',detail:'明远加工反馈已耗用包装膜 70 卷，需与本批加工数量对照。',check:'核对加工数量与加工方耗用记录。',role:'委外协调 / 加工方'},
  {id:'return',label:'退回记录',quantity:'20 卷',status:'退回待核',detail:'退回包装膜 20 卷，另有 10 卷仍在外待核。',check:'核对退回数量、在外余额及差异原因。',role:'仓管 / 委外协调'},
];
const stageDetails={issue:{rows:['加工协议：XY-2026-018 · 明远加工','包装膜供出：100 卷','加工方签收资料：待核'],href:'#warehouse',action:'查看仓储工作区'},consume:{rows:['加工方反馈耗用：70 卷','加工数量及耗用依据：待核'],href:'#subcontracting',action:'查看委外工作区'},return:{rows:['退回数量：20 卷，待核','另有 10 卷仍在外：待核'],href:'#subcontract-return-demo',action:'查看分次回收'}};

export default function SubcontractMaterialsDemo() {
  const [selected,setSelected] = useState('issue');
  const [reconcile,setReconcile] = useState(false);
  const [notes,setNotes] = useState({});
  const [preview,setPreview] = useState(null);
  const current = stages.find(item=>item.id===selected);
  return <main className="smd-page">
    <header className="smd-header"><div><p>采购与供应 / 委外辅料</p><h1>委外辅料与在外保管</h1><span>选择供出、耗用或退回记录，查看待核事项。</span></div><a href="#subcontract-journey">返回委外跟进</a></header>
    <div className="smd-notice">以下为本页业务资料：在外材料不等于本厂库存，查看不会办理领退、结算或改变库存。</div>
    <section className="smd-summary"><div><span>辅料与加工方</span><strong>包装膜</strong><small>明远加工在外保管</small></div><div><span>供出数量</span><strong>100 卷</strong><small>交接待核</small></div><div><span>耗用 / 退回</span><strong>70 卷 / 20 卷</strong><small>另有 10 卷在外待核</small></div></section>
    <div className="smd-layout"><section className="smd-card"><h2>选择记录</h2><p>分别查看各环节的数量和责任岗位。</p><button className="smd-reconcile-toggle" type="button" aria-expanded={reconcile} onClick={()=>setReconcile(value=>!value)}>{reconcile?'收起数量对照':'查看供出与去向对照'}</button>{reconcile&&<div className="smd-reconcile" aria-label="包装膜数量对照"><button type="button" onClick={()=>setSelected('issue')}>供出 <strong>100 卷</strong><small>交接待核</small></button><button type="button" onClick={()=>setSelected('consume')}>耗用 <strong>70 卷</strong><small>加工方反馈待核</small></button><button type="button" onClick={()=>setSelected('return')}>退回 <strong>20 卷</strong><small>退回待核</small></button><div>在外待核 <strong>10 卷</strong><small>需核对，不预判原因</small></div></div>}<div className="smd-options" aria-label="辅料记录">{stages.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.quantity} · {item.status}</small></button>)}</div></section>
      <section className="smd-card smd-detail" aria-live="polite"><div className="smd-detail-head"><div><p className="smd-kicker">委外辅料 / {current.label}</p><h2>{current.label}</h2></div><span>{current.status}</span></div><div className="smd-quantity"><span>本环节数量</span><strong>{current.quantity}</strong><small>包装膜 · 明远加工在外保管</small></div><p className="smd-description">{current.detail}</p><dl className="smd-facts"><div><dt>待核事项</dt><dd>{current.check}</dd></div><div><dt>后续岗位</dt><dd>{current.role}</dd></div></dl><details className="smd-check" key={current.id}><summary>查看{current.label}明细</summary><ul>{stageDetails[current.id].rows.map(row=><li key={row}>{row}</li>)}</ul></details><details className="smd-draft" key={'note-'+current.id}><summary>填写待核说明</summary><label>本环节说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{setNotes(previous=>({...previous,[current.id]:event.target.value}));setPreview(null);}} placeholder="填写需要核对的内容"/></label><button type="button" disabled={!(notes[current.id]||'').trim()} onClick={()=>setPreview({id:current.id,text:notes[current.id].trim()})}>预览说明</button>{preview?.id===current.id&&<p role="status">{current.label}：{preview.text}。用于预览，未办理领退。</p>}</details><div className="smd-note"><strong>数量需分别核对</strong><p>以上数量不代表本厂库存、费用或加工方记录已更新。</p></div><a className="smd-link" href={stageDetails[current.id].href}>{stageDetails[current.id].action} →</a><small className="smd-hint">各页面资料独立；进入后请重新选择单据，页面不会自动带入。</small></section></div>
  </main>;
}
