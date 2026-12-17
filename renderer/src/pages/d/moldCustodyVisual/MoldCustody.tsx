// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './moldCustody.css';
import {useMoldCustody} from './useMoldCustody';

/**
 * 模具交接查看
 *
 * 真实来源：/api/tnet/mold-custody —— 老库 modelInOut 169 张交接单（**外协模具进出**）。
 * 三环节对真实时间点：发出=sentAt、交接=handoverAt、完成回厂=finishedAt（status IN）。
 * 老库没有的：模具累计使用次数、库位、人员姓名（只有人员编码）→ 一律写「来源缺失」。
 * 版式不变；顶部说明改成实情（不是「车间领用归还」，是「发外协 / 交接 / 回厂」）。
 */
const MISSING = '来源缺失';
const d = (v) => (v ? String(v).slice(0, 10) : MISSING);

export default function MoldCustody({onBack}){
 const {docs, loading, error} = useMoldCustody();
 const [idx,setIdx]=useState(0);
 const [selected,setSelected]=useState('issue'),[side,setSide]=useState('send'),[checks,setChecks]=useState({});
 const key=`${selected}-${side}`,marked=checks[key]||[];
 const toggle=id=>setChecks(previous=>{const values=previous[key]||[];return {...previous,[key]:values.includes(id)?values.filter(item=>item!==id):[...values,id]};});
 const doc = docs[idx] || null;
 const stages=[
  {id:'issue',name:'库房发出',status: doc? (doc.sentAt?'已发出':'未记录') : '读取中',
   location: MISSING, owner: doc&&doc.maker?`编码 ${doc.maker}`:MISSING,
   detail: doc? `交接单 ${doc.docNo} · 模具 ${doc.moldCode}（${doc.moldModel||'无型号'}）于 ${d(doc.sentAt)} 发出，原因「${doc.reason||'未填'}」。` : (loading?'正在读取交接单…':error?`读取失败：${error}`:'无交接单'),
   next:'接收方核对编号、外观与随附资料后确认接收。'},
  {id:'receive',name:'车间接收',status: doc? (doc.handoverAt?'已交接':'未记录') : '读取中',
   location: MISSING, owner: doc&&doc.receiver?`编码 ${doc.receiver}`:MISSING,
   detail: doc? `交接时间 ${d(doc.handoverAt)}；接收方为人员编码 ${doc.receiver||'未填'}。模具在外协单位（${doc.supplierName||'未填'}）。` : (loading?'正在读取…':'—'),
   next:'外协单位完成改模/维修后送回，库房核对实物与记录。'},
  {id:'return',name:'归还确认',status: doc? (doc.finishedAt?'已完成回厂':'未回厂') : '读取中',
   location: MISSING, owner: MISSING,
   detail: doc? `完成时间 ${d(doc.finishedAt)}；现有数据状态 ${doc.status}${doc.isOpen?'（仍未关闭）':''}。客户 ${doc.customerName||'未填'} · 型材 ${doc.profileName||'未填'}。` : (loading?'正在读取…':'—'),
   next:'库房核对实物和归还记录后确认入库，再安排维护检查。'},
 ];
 const current=stages.find(item=>item.id===selected)||stages[0];
 return <main className="mold-custody-demo"><header className="mc-head"><div><p>模具工作台 / 领用与归还</p><h1>模具交接查看</h1><span>{doc?`${doc.moldCode}（${doc.moldModel||'无型号'}）的发出、交接与回厂，发出方和接收方分开核对。`:'现有交接单读取中…'}</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#tooling-journey')}>返回模具跟进</button></header>
 <section className="mc-summary">
  <div><span>模具编号</span><strong>{doc?doc.moldCode:'—'}</strong><small>{doc?`交接单 ${doc.docNo} · 客户 ${doc.customerName||'未填'}`:'—'}</small></div>
  <div><span>外协单位</span><strong>{doc? (doc.supplierName||MISSING) : '—'}</strong><small>{doc?`原因：${doc.reason||'未填'}`:'—'}</small></div>
  <div><span>当前查看环节</span><strong>{current.name}</strong><small>{current.status}</small></div>
 </section>
 <p className="mc-note">{loading?'正在读取现有交接单…':error?`读取失败：${error}`:`现有数据共 ${docs.length} 张模具交接单（外协进出）。`}以下为真实记录查看，不执行发出、接收或归还；交接记录不等于责任已转移。累计使用次数与库位现有数据没有来源。</p>
 <div className="mc-grid">
  <section className="mc-panel"><h2>交接单</h2><p>按发出日期倒序，共 {docs.length} 张。</p>
   <div className="mc-options" role="group" aria-label="选择交接单">{docs.slice(0,20).map((x,i)=><button type="button" key={x.id} aria-pressed={idx===i} onClick={()=>setIdx(i)}><span><strong>{x.moldCode}</strong><small>{x.docNo}</small></span><em>{x.sentAt?String(x.sentAt).slice(5,10):'—'}</em></button>)}</div>
   <h2 style={{marginTop:14}}>交接环节</h2><p>选择环节查看责任与时间。</p>
   <div className="mc-options" role="group" aria-label="选择交接环节">{stages.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.owner}</small></span><em>{item.status}</em></button>)}</div>
  </section>
  <section className="mc-panel" aria-live="polite"><div className="mc-title"><div><p className="mc-kicker">模具 {doc?doc.moldCode:'—'}</p><h2>{current.name}</h2></div><span className="mc-status">{current.status}</span></div><p>{current.detail}</p>
   <dl className="mc-facts"><div><dt>当前保管位置</dt><dd>{current.location}</dd></div><div><dt>责任岗位</dt><dd>{current.owner}</dd></div><div><dt>交接状态</dt><dd>{current.status}</dd></div><div><dt>累计使用</dt><dd>{MISSING}（现有数据没有使用次数）</dd></div></dl>
   <section className="mc-sides"><h3>交接双方资料</h3><div role="group" aria-label="选择交接方"><button type="button" aria-pressed={side==='send'} onClick={()=>setSide('send')}>发出方</button><button type="button" aria-pressed={side==='receive'} onClick={()=>setSide('receive')}>接收方</button></div>
    <p>{side==='send'?`发出方：人员编码 ${doc?.maker||'未填'}，发出日期 ${d(doc?.sentAt)}。`:`接收方：人员编码 ${doc?.receiver||'未填'}，交接日期 ${d(doc?.handoverAt)}。`}</p>
    <ul>{(side==='send'?[`核对模具编号 ${doc?.moldCode||'—'} 与交接单 ${doc?.docNo||'—'}。`,'核对发出时外观及随附资料清单。']:['核对实物编号、外观及接收位置。','接收记录需接收方本人确认，发出方不能代签。']).map(item=><li key={item}>{item}</li>)}</ul>
    <div className="mc-local-check"><strong>本次查看标记 {marked.length} / 3</strong>{[['number',`模具编号 ${doc?.moldCode||'—'}`],['appearance','模具外观'],['records','交接记录与随附资料']].map(([id,label])=><label key={id}><input type="checkbox" checked={marked.includes(id)} onChange={()=>toggle(id)}/>{label}</label>)}<small>仅本页核对标记，双方确认仍需在工作区分别完成。</small></div>
    <small>切换双方资料不执行确认；交接记录不等于保管责任已转移。</small>
   </section>
   <div className="mc-next"><strong>下一步</strong><p>{current.next}</p></div>
   <a className="mc-mobile" href="#mobile-mold-handoff-demo">查看移动交接记录 →</a><small>各页记录独立，进入后请重新选择模具和交接单。</small><a href="#tooling-journey">查看模具跟进 <span aria-hidden="true">→</span></a>
  </section>
 </div></main>;
}
