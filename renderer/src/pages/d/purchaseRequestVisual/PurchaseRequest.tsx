// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './purchaseRequest.css';

// 2026-12-10 Q68：原来两条申请是编造的（申请号、生产单、提出人、1,000 千克铝棒、120 件包装材料）。
// 改为读真物料需求申请：GET /api/tnet/material-requisition/list（material_requisition 4,328 张 / 明细 9,408 行，
// 老系统唯一审批真跑过的模块）。申请行里没有物料名与数量，所以这两栏如实写「见明细」。
const STATUS_TEXT={pending:'待审批',approved:'已批复',rejected:'已驳回'};
const buildRequests=(rows)=>rows.map((r)=>({
 id:r.requisitionNo,
 source:'领用申请',
 sourceDetail:`${r.departmentName||'部门未标'} · 申请人 ${r.requestedByName||r.requestedByCode||'未标'}`,
 sourceDate:r.requestedOn,
 material:`明细 ${r.lineCount} 行（物料见明细）`,
 quantity:'见明细',
 purpose:r.departmentName||'用途未标',
 status:STATUS_TEXT[r.status]||r.status,
 progress:`该申请由 ${r.departmentName||'相关部门'} 于 ${r.requestedOn} 提出，共 ${r.lineCount} 行明细；审批状态为「${STATUS_TEXT[r.status]||r.status}」。`,
 next:'审批通过后由采购岗转询价；核准只代表数量被批准，尚未生成采购单。',
}));
export default function PurchaseRequest({onBack}){
 const [rows,setRows]=React.useState([]),[loadErr,setLoadErr]=React.useState('');
 React.useEffect(()=>{let alive=true;fetch('/api/tnet/material-requisition/list?pageSize=50',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(alive)setRows(Array.isArray(d?.items)?d.items:[]);}).catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
  return()=>{alive=false;};},[]);
 const requests=buildRequests(rows);
 const [filter,setFilter]=useState('全部'),[selected,setSelected]=useState(''),[drafts,setDrafts]=useState({}),[preview,setPreview]=useState('');
 const STATUSES=['全部','待审批','已批复'];
 const visible=requests.filter(item=>filter==='全部'||item.status===filter),current=visible.find(item=>item.id===selected)||visible[0];
 const EMPTY_REQUEST={id:'—',source:'—',sourceDetail:'—',sourceDate:'—',material:'—',quantity:'—',purpose:'—',status:'无申请',progress:'没有可查看的申请。',next:'—'};
 const cur=current||EMPTY_REQUEST;
 return <main className="purchase-request-demo"><header className="pq-head"><div><p>采购工作台 / 采购申请</p><h1>采购申请</h1><span>按计划备料与临时需求查看申请、核准进度和下一步办理。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#purchase-journey')}>返回采购跟进</button></header>
 <p className="pq-note">本页只查看与暂存草稿，正式办理在工作区完成；不代出申请或审批，也不生成采购单。</p><div className="pq-grid"><section className="pq-panel"><div className="pq-title"><div><h2>采购申请</h2><p>按来源筛选并选择申请。</p></div><small>{visible.length} 项</small></div><div className="pq-filters" role="group" aria-label="按申请来源筛选">{STATUSES.map(item=><button type="button" key={item} aria-pressed={filter===item} onClick={()=>setFilter(item)}>{item}</button>)}</div><div className="pq-list">{visible.map(item=><button type="button" key={item.id} aria-pressed={current?.id===item.id} onClick={()=>setSelected(item.id)}><span className="pq-list-top"><strong>{item.material}</strong><em>{item.status}</em></span><span>{item.id} · {item.source}</span><small>申请数量 {item.quantity}</small></button>)}</div></section>
 <section className="pq-panel" aria-live="polite"><div className="pq-title"><div><p className="pq-kicker">{cur.id} · {cur.source}</p><h2>{cur.material}</h2></div><span className="pq-status">{cur.status}</span></div><dl className="pq-facts"><div><dt>申请来源</dt><dd>{cur.source}</dd></div><div><dt>来源单据</dt><dd>{cur.sourceDetail}</dd></div><div><dt>申请数量</dt><dd>{cur.quantity}</dd></div><div><dt>用途</dt><dd>{cur.purpose}</dd></div><div><dt>当前状态</dt><dd>{cur.status}</dd></div></dl><p className="pq-rule">核准只表示申请数量被批准；核准后进入询价，尚未生成采购单。</p><details className="pq-source" key={"source-"+cur.id}><summary>查看需求来源</summary><dl><div><dt>来源说明</dt><dd>{cur.sourceDetail}</dd></div><div><dt>使用日期</dt><dd>{cur.sourceDate}</dd></div></dl><p>来源资料需在对应工作区重新核对；本页只查看与暂存草稿，正式办理在工作区完成；不计入计划、仓储或采购记录。</p></details><details className="pq-draft" key={"draft-"+cur.id}><summary>填写采购申请草稿</summary><p>{cur.material} · 单位 {'千克'}；草稿只保留在本页。</p><label>申请数量（{'千克'}）<input type="number" min="0" step="any" value={drafts[cur.id]?.quantity||''} onChange={event=>{const value=event.target.value;setDrafts(previous=>({...previous,[cur.id]:{...previous[cur.id],quantity:value}}));setPreview('');}} placeholder="输入数量" /></label><label>采购用途<input value={drafts[cur.id]?.purpose||''} onChange={event=>{const value=event.target.value;setDrafts(previous=>({...previous,[cur.id]:{...previous[cur.id],purpose:value}}));setPreview('');}} placeholder="输入用途" /></label><button type="button" onClick={()=>setPreview(cur.id)}>预览申请草稿</button>{preview===cur.id&&<div className="pq-draft-preview" role="status"><strong>申请草稿 · 未提交</strong><p>参考申请：{cur.id} · {cur.material}</p><p>需求来源：{cur.sourceDetail}</p><p>数量：{drafts[cur.id]?.quantity?drafts[cur.id].quantity+' '+('千克'):'未填写'}</p><p>用途：{drafts[cur.id]?.purpose?.trim()||'未填写'}</p><small>草稿尚未提交审核。</small></div>}</details><div className="pq-progress"><strong>当前情况</strong><p>{cur.progress}</p><strong>下一步</strong><p>{cur.next}</p></div><small>进入工作区后请重新选择对应申请。</small><a href="#procurement">查看采购申请工作区 <span aria-hidden="true">→</span></a></section></div></main>;
}
