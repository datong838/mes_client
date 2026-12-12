// @ts-nocheck — 视觉稿移植（九十六节）；2026-12-10 接真数据
/**
 * 本班工序卡 —— 数据来自 /api/tnet/page/shop-floor（work_operation 69,322 道工序）
 *
 * 口径（照 §〇之四「原有设计不动、数据实事求是」）：
 *   · 版式、列、徽章、详情面板结构全部保留，只把写死的 3 条样例换成真值；
 *   · 工序名 opName 由端点按 sequence_no 还原（<1000 时 sequence_no-1 = 工序码，覆盖率 99.65%），
 *     还原不出的显示「来源缺失」，不编；
 *   · 设备 / 班组 / 已完数量：work_operation 没有这些列，同样显示「来源缺失」，不补零；
 *   · 状态实测只有 ready 一种（69,322 条），映射为「待开工」；出现新值原样显示，不预设三态。
 */
import React,{useEffect,useMemo,useState} from 'react';
import './shopFloor.css';
import {readChoice, saveChoice} from '../../../components/visualShared/reviewDecisions';
import {readLogin} from '../../../lib/loginSession';

const STATE_CN:Record<string,string>={ready:'待开工'};
const TONE:Record<string,string>={待开工:'info'};
const dash=(v)=> (v===null||v===undefined||v==='')?'来源缺失':String(v);

function SfTable(){
  const [page,setPage]=useState(1);
  const [status,setStatus]=useState('');
  const [items,setItems]=useState([]);
  const [statuses,setStatuses]=useState([]);
  const [total,setTotal]=useState(0);
  const [note,setNote]=useState('');
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [q,setQ]=useState('');
  const [sel,setSel]=useState('');
  const [preview,setPreview]=useState(false);
  const pageSize=20;

  useEffect(()=>{
    let alive=true; setLoading(true); setError('');
    const p=new URLSearchParams({page:String(page),pageSize:String(pageSize)});
    if(status) p.set('status',status);
    fetch(`/api/tnet/page/shop-floor?${p}`)
      .then(r=>{if(!r.ok)throw new Error(`HTTP ${r.status}`);return r.json();})
      .then(d=>{if(!alive)return;
        setItems(d.items||[]); setTotal(d.total||0); setStatuses(d.statuses||[]); setNote(d.note||'');
        if((d.items||[]).length && !(d.items||[]).some(x=>x.id===sel)) setSel(d.items[0].id);
      })
      .catch(e=>{if(alive)setError(String(e?.message||e));})
      .finally(()=>{if(alive)setLoading(false);});
    return()=>{alive=false;};
  },[page,status]);

  const rows=useMemo(()=>items.filter(t=>!q.trim()||`${t.orderNo}${t.itemName}${t.opName}`.includes(q.trim())),[items,q]);
  const cur=rows.find(t=>t.id===sel)||rows[0]||items[0]||null;
  const curState=cur?(STATE_CN[cur.status]||dash(cur.status)):'';
  const handoffKey=cur?('shopfloor:handoff:'+cur.id):'';
  const [handed,setHanded]=useState(()=>readChoice(handoffKey));
  useEffect(()=>{setHanded(handoffKey?readChoice(handoffKey):null);},[handoffKey]);
  const stamp=()=>new Date().toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  const me=readLogin()?.person||'当前经办';
  const pick=(id)=>{setSel(id);if(window.matchMedia('(max-width:768px)').matches)requestAnimationFrame(()=>document.getElementById('sf-detail')?.scrollIntoView({behavior:'smooth',block:'start'}));};
  const pageCount=Math.max(1,Math.ceil(total/pageSize));
  const sumQty=rows.reduce((a,t)=>a+(Number(t.plannedQty)||0),0);
  const uomOnce=[...new Set(rows.map(t=>t.uom).filter(Boolean))];
  const qtyText=sumQty?`计划 ${sumQty.toLocaleString()}${uomOnce.length===1?' '+uomOnce[0]:''}（本页）`:'—';

  return <main className="qj-page">
    <header className="qj-page-head"><div><p>生产现场 / 班组任务</p><h1>本班工序卡 · 生产任务</h1><span className="qj-badge" data-tone="warning">共 {total.toLocaleString()} 项工序卡{status?` · 筛选「${STATE_CN[status]||status}」`:''}</span></div><a className="qj-btn" href="#workbench">返回我的工作</a></header>
    <div className="qj-filter">
      <label>生产单／产品／工序<input value={q} onChange={e=>setQ(e.target.value)} placeholder="在当前页内筛选"/></label>
      <label>状态<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}>
        <option value="">全部</option>
        {statuses.map(s=><option key={s} value={s}>{STATE_CN[s]||s}</option>)}
      </select></label>
      <button type="button" onClick={()=>{setQ('');setStatus('');setPage(1);}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>本班工序卡</h2><span>第 {page} / {pageCount} 页 · 本页 {rows.length} 条 · 点选行查看工序详情</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>生产单</th><th>产品</th><th>工序</th><th>计划 / 已完数量</th><th>设备</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>{rows.map(t=>{
        const st=STATE_CN[t.status]||dash(t.status);
        return <tr key={t.id} data-selected={cur?.id===t.id}>
          <td data-label="生产单"><strong>{dash(t.orderNo)}</strong></td><td data-label="产品">{dash(t.itemName)}</td>
          <td data-label="工序">{dash(t.opName)}</td>
          <td data-label="计划 / 已完数量">计划 {t.plannedQty==null?'来源缺失':`${Number(t.plannedQty).toLocaleString()}${t.uom?' '+t.uom:''}`} · 已完 来源缺失</td>
          <td data-label="设备">来源缺失</td>
          <td data-label="状态"><span className="qj-badge" data-tone={TONE[st]||'info'}>{st}</span></td>
          <td data-label="操作"><button type="button" className="qj-link" onClick={()=>pick(t.id)}>查看 →</button></td>
        </tr>;})}</tbody>
      <tfoot><tr><td colSpan="3">合计（本页）</td><td colSpan="4">{qtyText} · 已完数量来源缺失</td></tr></tfoot>
    </table></div>
    {loading&&<p className="qj-empty">正在读取工序卡…</p>}
    {error&&<p className="qj-empty">读取失败：{error}</p>}
    {!loading&&!error&&rows.length===0&&<p className="qj-empty">当前条件下没有工序卡。<button type="button" onClick={()=>{setQ('');setStatus('');setPage(1);}}>清除条件</button>后查看全部 {total.toLocaleString()} 条。</p>}
    <div className="qj-filter" style={{justifyContent:'flex-end'}}>
      <button type="button" disabled={page<=1||loading} onClick={()=>setPage(p=>Math.max(1,p-1))}>上一页</button>
      <button type="button" disabled={page>=pageCount||loading} onClick={()=>setPage(p=>Math.min(pageCount,p+1))}>下一页</button>
    </div>
    <p className="qj-hint">已报数量 ≠ 已入库 · 报工只记录本班产出，不生成质量结论；暂收不等于已入库，差异待核前不更新库存用途。</p>
    {cur&&<section id="sf-detail" className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{dash(cur.orderNo)} · 第 {cur.sequenceNo} 序</span><h2>{dash(cur.itemName)}</h2></div><span className="qj-badge" data-tone={TONE[curState]||'info'}>{curState}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>当前工序</dt><dd>{dash(cur.opName)}{cur.opCode?`（工序码 ${cur.opCode}）`:''}</dd></div><div><dt>设备</dt><dd>来源缺失</dd></div>
        <div><dt>班组</dt><dd>来源缺失</dd></div><div><dt>计划数量</dt><dd>{cur.plannedQty==null?'来源缺失':`${Number(cur.plannedQty).toLocaleString()}${cur.uom?' '+cur.uom:''}`}</dd></div>
        <div><dt>已完 / 已报数量</dt><dd>来源缺失</dd></div><div><dt>下一步</dt><dd>按下道工序计划推进；工序顺序取自 sequence_no</dd></div>
      </dl>
      {preview&&<div className="qj-receipt"><strong>交接单预览 · {dash(cur.orderNo)}</strong><dl className="qj-fieldgrid"><div><dt>工序</dt><dd>{dash(cur.opName)}</dd></div><div><dt>设备 / 班组</dt><dd>来源缺失</dd></div><div><dt>计划 / 已报</dt><dd>{cur.plannedQty==null?'来源缺失':`${Number(cur.plannedQty).toLocaleString()}${cur.uom?' '+cur.uom:''}`} / 来源缺失</dd></div><div><dt>下一步</dt><dd>按下道工序计划推进</dd></div></dl><small>这是页面预览，不等于下一岗已受理；受理与报工在报工工作区各自留痕。</small></div>}
      <footer className="qj-actions"><button type="button" onClick={()=>setPreview(v=>!v)}>{preview?'收起交接单预览':'预览交接单'}</button>{handed?<span className="qj-handed" role="status">已交接 · {handed.by} · {handed.at} → {handed.to}</span>:<button type="button" onClick={()=>{const r={by:me,at:stamp(),to:'下一责任岗'};saveChoice(handoffKey,r);setHanded(r);}}>记下已交接给下一责任岗</button>}<a className="qj-primary" href="#reporting">进入报工工作区 →</a></footer>
    </section>}
    {note&&<p className="qj-hint">{note}</p>}
  </main>;
}
export default function ShopFloor({onOpen}){return <SfTable/>;}
