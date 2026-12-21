// @ts-nocheck — 视觉稿移植（九十三节）
// 2026-12-12 F14：来源卡不再吃本地合成 catalog（原 3 条 synthetic 行），改为逐类读端点
// page/settlement-sources：5 类渲染真行、3 类只显示"真库无承载单据"。可结余量因历史无源一律阻断。
import React,{useEffect,useRef,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {selectionFor,inspectSelection,prepareSources,toSource} from './sourcePreparation';
import {useSettlementSourceKinds,useSettlementSourceRows,describeSettlementSources,fmtCount} from './useSettlementSources';

function KindCard({meta,onRows}){
 const data=useSettlementSourceRows(meta.kind,20);
 useEffect(()=>{if(!data.loading&&!data.error&&data.rows.length)onRows(meta.kind,data.rows);},[meta.kind,data.loading,data.error,data.rows]);
 if(!meta.ready)return <section className="surface settlement-section" data-testid={`source-blocked-${meta.kind}`}><h2>{meta.label} · 现有数据没有承载单据</h2><p role="status">{meta.blockedReason}</p><p>缺项：{meta.missing.join('、')}；不渲染量价表，不补 0，不造样例行。</p><p className="ui-hint">{meta.note}</p></section>;
 return <section className="surface settlement-section" data-testid={`source-kind-${meta.kind}`}><h2>{meta.label} · 现有数据 {fmtCount(data.total)} 行{data.loading?'（读取中…）':''}</h2>
  {data.error&&<p role="alert">来源读取失败：{data.error}</p>}
  <p className="ui-hint">{meta.note}</p>
  <div className="settlement-table-scroll">  <table className="settlement-table"><thead><tr><th>单据号</th><th>日期</th><th>往来方</th><th>物料</th><th>数量 / 单位</th><th>原单价</th><th>税率</th><th>金额 / 税额</th><th>行版本</th></tr></thead><tbody>
   {data.rows.map(r=><tr key={r.id}><td>{r.docNo||'—'}</td><td>{r.docDate||'—'}</td><td>{r.partnerName||r.partnerCode||'—'}</td><td>{r.itemName||r.itemCode||'—'}</td><td>{r.quantity??'—'} {r.uomName||r.uomCode||'(无单位)'}</td><td>{r.unitPrice??'—'}</td><td>{r.taxRate??'—'}</td><td>{r.amount??'—'} / {r.taxAmount??'—'}</td><td>{r.version}（{r.versionKind==='row_version'?'行版本':'内容哈希'}）</td></tr>)}
  </tbody></table></div>
  <p className="ui-hint">只显示前 {data.rows.length} / {fmtCount(data.total)} 行；单位来源：{data.uomOrigin}；往来方：{data.partnerOrigin}。</p>
  <p className="ui-hint">已结算历史：现有数据暂无「某来源行已结多少」的已结回指数据，故本类不给可结余量、不给逐行净税。</p>
 </section>;
}

export default function SourcePreparationPanel(){
 const [s,set]=useWorkspaceState('fin01-multisource-preparation-v1',()=>({selections:[],scene:'ready',prepared:null}));
 const [busy,setBusy]=useState(false),[failure,setFailure]=useState('');const serial=useRef(0);
 const [rowsByKind,setRows]=useState({});
 const [activeKind,setActiveKind]=useState('');
 const kinds=useSettlementSourceKinds();
 const options={allowed:s.scene!=='denied',online:s.scene!=='offline',periodOpen:s.scene!=='period'};
 const edit=patch=>{serial.current++;set(v=>({...v,...patch,prepared:null}));setFailure('');};
 const remember=(kind,rows)=>setRows(v=>{const old=v[kind];if(old&&old.length===rows.length&&old[0]?.id===rows[0]?.id)return v;return {...v,[kind]:rows};});
 const directionOf=kind=>(kinds.kinds.find(k=>k.kind===kind)||{}).direction||'payable';
 const allSources=Object.keys(rowsByKind).flatMap(kind=>(rowsByKind[kind]||[]).map(r=>toSource(r,kind,directionOf(kind))));
 const sourcesFor=kind=>(rowsByKind[kind]||[]).map(r=>toSource(r,kind,directionOf(kind)));
 const picks=kind=>{const list=sourcesFor(kind);const defaults=selectionFor(list);return list.map((src,i)=>s.selections.find(x=>x.sourceId===src.id)||defaults[i]);};
 const change=(kind,id,patch)=>{const next=picks(kind).map(r=>r.sourceId===id?{...r,...patch}:r);const ids=new Set(sourcesFor(kind).map(src=>src.id));const others=s.selections.filter(x=>!ids.has(x.sourceId));edit({selections:[...others,...next]});};
 const chosenKinds=kinds.kinds.filter(k=>k.ready);
 let preview,error='';try{preview=inspectSelection(s.selections,{...options,sources:allSources});}catch(e){error=e.message;}
 async function prepare(){const id=++serial.current;setBusy(true);try{const p=await prepareSources(s.selections,{...options,sources:allSources});if(id===serial.current)set(v=>({...v,prepared:p}));}catch(e){if(id===serial.current)setFailure(e.message);}finally{setBusy(false);}}
 return <section className="settlement-workspace settlement-source-preparation"><header className="surface settlement-section"><h1>结算来源逐源核对（8 类）</h1><p className="ui-hint">结算会计 · CNY · 全部行来自现有数据 page/settlement-sources。先核真来源行，再谈逐行价税；可结余量在历史未采齐前不给值。</p><p className="ui-hint">当前为本地核对；尚未形成债务、发票、付款或业务回执。</p><p className="settlement-help" data-testid="source-truth-line">{describeSettlementSources(kinds)}</p><p className="settlement-help">当前办理条件：{({ready:'当前有权、在线、期间可准备',denied:'数据范围或权限不足',offline:'离线，当前来源不可核',period:'应付期间关闭'})[s.scene]}。</p><DesignTool title="多来源核对设计条件"><label className="settlement-field"><span>当前办理条件</span><select value={s.scene} disabled={busy} onChange={e=>edit({scene:e.target.value})}><option value="ready">当前有权、在线、期间可准备</option><option value="denied">数据范围或权限不足</option><option value="offline">离线，当前来源不可核</option><option value="period">应付期间关闭</option></select></label></DesignTool></header>
 {kinds.loading?<section className="surface settlement-section"><p>正在读取 8 类来源…</p></section>:kinds.error?<section className="surface settlement-section"><p role="alert">来源清单读取失败：{kinds.error}</p></section>:<><div className="settlement-source-tabs compact-tabs" role="tablist" aria-label="来源类别">{kinds.kinds.map(meta=><button key={meta.kind} type="button" role="tab" aria-selected={(activeKind||kinds.kinds[0]?.kind)===meta.kind} onClick={()=>setActiveKind(meta.kind)}><strong>{meta.label}</strong></button>)}</div><div className="settlement-source-cards">{kinds.kinds.filter(meta=>meta.kind===(activeKind||kinds.kinds[0]?.kind)).map(meta=><KindCard key={meta.kind} meta={meta} onRows={remember}/>)}</div></>}
 <section className="surface settlement-section"><h2>纳入本次核对与逐行价税</h2>
  {chosenKinds.filter(meta=>meta.kind===(activeKind||kinds.kinds[0]?.kind)).map(meta=>{const list=sourcesFor(meta.kind);if(!list.length)return null;const sel=picks(meta.kind);return <div key={meta.kind} data-testid={`source-select-${meta.kind}`}><h3>{meta.label}</h3>{list.slice(0,20).map((src,i)=>{const row=sel[i];return <div key={src.id} className="settlement-field"><label><input type="checkbox" checked={row.selected} disabled={busy||s.scene==='denied'} onChange={e=>change(meta.kind,src.id,{selected:e.target.checked})}/> {src.label}</label>{row.selected&&<><span>可结余量：未采齐（历史无源）</span><label className="settlement-field"><span>本次分量 · {src.uomLabel||'CNY原净额'}</span><input inputMode="decimal" value={row.amount??''} disabled={busy} onChange={e=>change(meta.kind,src.id,{amount:e.target.value})}/></label></>}</div>;})}</div>;})}
  {error||failure?<p role="alert" data-testid="source-chain-error">{error||failure}。保留原分量，由对应责任岗补齐或核差后重新准备。</p>:<><div className="settlement-source-cards">{preview.lines.map(l=><dl className="facts" key={l.sourceId}><dt>{l.label}</dt><dd>{l.measure} {l.uomLabel||'CNY净额'}</dd><dt>净 / 税 / 总额 · CNY</dt><dd>{l.netAmount} / {l.taxAmount} / {l.totalAmount}</dd></dl>)}</div><p>合计净额 {preview.netAmount} / 税额 {preview.taxAmount} / 应付总额 {preview.totalAmount} CNY。</p></>}
  <button className="button primary" disabled={busy||!!error} onClick={prepare}>{busy?'正在封存本地准备…':'保存完整业务核对输入'}</button>
  {s.prepared&&s.scene!=='denied'&&<div role="status"><h3>业务核对输入已保存</h3><p>下一责任：结算会计核源 → 有权确认岗。当前没有执行凭据或成功结果，不据此开票或付款；字段变化后须重新准备。</p><details><summary>读取准确动作原输入与价税来源</summary><pre className="settlement-original">{JSON.stringify({business:s.prepared.business,requestDigest:s.prepared.requestDigest,priceSnapshot:s.prepared.priceSnapshot},null,2)}</pre></details></div>}
  <p>报表输出后续消费真实债务及逐来源映射；知识引用按受权范围读取。AI可解释本地差额与缺项，不能把准备当作批准或业务效力。已结算历史无源（H8）时本页不给可结余量、不给逐行净税——这是阻断，不是降级展示。</p></section></section>;
}
