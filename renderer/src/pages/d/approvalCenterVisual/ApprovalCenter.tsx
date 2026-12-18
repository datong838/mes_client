// @ts-nocheck — 视觉稿移植（九十五节）
import {quotationReviewSample} from '../../../components/visualShared/quotationReviewSample';
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../collaborationVisual/collaboration.css';
// 2026-12-10 Q68：原来四条审批记录写死 AP-10x 编号、采购单/报价单/检验批次号、100 千克数量与人名。
// 审批中心没有独立表（审批由各域命令处理），此处只保留四类审批的核对要点，不编单号与数量。
// P10/F33（2026-12-13）：details 里的库数字（customer_quote 0 张 / 4,610 张收货单 /
// quality_disposition_decision 0 行）原为写死快照，改为组件内 useMemoRecords() 用
// page/workbench-facts + page/receiving-summary 现算；取不到显示「—」。
const numFmt=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('zh-CN'):'—';
export const records=[
 {id:'审批记录一',title:'采购单资料审核',document:'采购单（未编号）',sender:'采购岗',time:'—',state:'待审阅',summary:'核对供应商、物料、采购数量及交货要求。',details:[['供应商','以采购单原件为准'],['物料','以采购单原件为准'],['采购数量','以采购单原件为准']],href:'#purchase-order',action:'进入采购单工作区'},
 {id:'审批记录二',title:'销售报价资料审核',document:'报价单（未编号）',sender:'销售岗',time:'—',state:'待审阅',summary:'核对客户、产品规格及报价资料。',details:[['客户','以报价单原件为准'],['产品','以报价单原件为准'],['报价行','customer_quote 无，暂无报价单']],href:'#quotation',action:'进入报价工作区'},
 {id:'审批记录三',title:'检验处置资料审核',document:'检验记录（未编号）',sender:'检验岗',time:'—',state:'待审阅',summary:'查看检验记录和质量处置资料。',details:[['物料','以实际批次为准'],['收货批次','收货单数见下（现算）'],['处置资料','quality_disposition_decision 行数见下（现算）']],href:'#quality-journey',action:'查看来料质量跟进'},
 {id:'审批记录四',title:'图纸与规格资料查看',document:'图纸与规格（未编号）',sender:'产品工程岗',time:'—',state:'已查看',summary:'查阅产品的图纸公差与规格。',details:[['产品','以规格主数据为准'],['图纸版本','按实际版本'],['规格资料','customer_spec_revision 见规格工作区']],href:'#drawing-spec-demo',action:'查看图纸与规格'},
];
export function useApprovalRecords(){
  const [recs,setRecs]=React.useState(records);
  React.useEffect(()=>{
    let alive=true;
    Promise.all([
      fetch('/api/tnet/page/workbench-facts',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():null).catch(()=>null),
      fetch('/api/tnet/page/receiving-summary',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():null).catch(()=>null),
    ]).then(([facts,recv])=>{
      if(!alive)return;
      // quality_quotes: facts 里没有 customer_quote/quality_disposition_decision 的现值——
      // 这两处展示用「0 行」结论也应现算；先从 workbench-facts 拿，缺则「—」。
      const n=k=>{const v=facts?.facts?.[k];return typeof v==='number'?v:null;};
      const receipts=n('receipts')!==null?n('receipts'):(recv?.summary?.receipts??null);
      setRecs(records.map(item=>{
        if(item.id==='审批记录二')return {...item,details:[['客户','以报价单原件为准'],['产品','以报价单原件为准'],['报价行',`customer_quote ${n('customerQuotes')!==null?numFmt(n('customerQuotes')):'—'} 张（现算）`]]};
        if(item.id==='审批记录三')return {...item,details:[['物料','以实际批次为准'],['收货批次',`${receipts!==null?numFmt(receipts):'—'} 张收货单可查（现算）`],['处置资料',`quality_disposition_decision ${n('qualityDispositions')!==null?numFmt(n('qualityDispositions')):'—'} 行（现算）`]]};
        return item;
      }));
    });
    return()=>{alive=false;};
  },[]);
  return recs;
}
export default function ApprovalCenter({onOpen}){const recs=useApprovalRecords();const [filter,setFilter]=useWorkspaceState('approval-filter','全部事项'),[query,setQuery]=useWorkspaceState('approval-query',''),[selected,setSelected]=useWorkspaceState('approval-selected','AP-101'),[checked,setChecked]=useWorkspaceState('approval-review-checks',{});const visible=recs.filter(item=>(filter==='全部事项'||item.state===filter)&&[item.title,item.document,item.sender].some(value=>value.includes(query.trim()))),active=visible.find(item=>item.id===selected)||visible[0];return <main className="collab-page approvals"><header className="collab-heading"><div><p>我的工作 / 审阅事项</p><h1>待我审阅</h1><span>本次案例 · 查看需要核对的采购单、报价单和质量资料。</span></div><a href="#workbench" className="collab-back">返回我的工作</a></header><section className="collab-summary" aria-label="审阅事项概览"><div><span>全部事项</span><strong>{recs.length}</strong><small>当前列表中的事项</small></div><div><span>待审阅</span><strong>{recs.filter(item=>item.state==='待审阅').length}</strong><small>查看单据与资料</small></div><div><span>已查看</span><strong>{recs.filter(item=>item.state==='已查看').length}</strong><small>可继续查看详情</small></div></section><div className="collab-columns"><section className="collab-list"><header><div><h2>审阅事项</h2><p>选择事项查看单据和资料</p></div><label>查找事项<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索采购单、报价单或批次"/></label></header><nav className="collab-filters" aria-label="筛选审阅事项">{['全部事项','待审阅','已查看'].map(name=><button key={name} type="button" aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}</button>)}</nav><div className="collab-items">{visible.map(item=><button key={item.id} className="collab-item" type="button" aria-pressed={active?.id===item.id} onClick={()=>setSelected(item.id)}><span className="collab-item-top"><strong>{item.title}</strong><span className="collab-item-meta">{item.document} · {item.sender} · {item.time}</span><em>{item.state}</em></span></button>)}{!visible.length&&<div className="collab-empty" role="status"><p>没有找到相关审阅事项。</p><button type="button" className="collab-back" onClick={()=>{setQuery('');setFilter('全部事项');}}>清除条件，查看全部事项</button></div>}</div></section><aside className="collab-detail" aria-live="polite">{active?<><p className="collab-kicker">审阅详情 · {active.id}</p><h2>{active.title}</h2><span className="collab-badge">{active.state}</span><dl><div><dt>相关单据</dt><dd>{active.document}</dd></div><div><dt>提交岗位</dt><dd>{active.sender}</dd></div><div><dt>提交时间</dt><dd>{active.time}</dd></div>{active.details.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><section><h3>需要查看</h3><p>{active.summary}</p><details><summary>展开资料核对清单</summary><p>勾选仅用于本次查看，不代表审阅通过。</p>{active.details.map(([label])=><label key={label} style={{display:"flex",gap:"8px",alignItems:"center",margin:"8px 0"}}><input type="checkbox" checked={!!checked[active.id]?.[label]} onChange={event=>setChecked(previous=>({...previous,[active.id]:{...previous[active.id],[label]:event.target.checked}}))}/>核对{label}</label>)}</details></section><small>打开本次审阅对应的资料。</small><a className="collab-primary" href={active.href} onClick={()=>onOpen?.(active.href.slice(1))}>{active.action} <span aria-hidden="true">→</span></a></>:<p>选择审阅事项后查看详情。</p>}</aside></div></main>}
