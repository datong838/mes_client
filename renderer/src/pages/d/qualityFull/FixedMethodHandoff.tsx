// @ts-nocheck — 视觉稿移植（八十九节）
import React,{useMemo,useState} from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import {useWorkspaceSnapshot} from '../customerDemand/WorkspaceSession';
import {readFixedMethodHandoff} from './fixedMethodHandoff';
import '../inventory/sameOrderReturn.css';
import './quality.css';
function MethodOriginal({proof}){
 const text=useMemo(()=>JSON.stringify(proof,null,2),[proof]),[page,setPage]=useState(0),size=8000,pages=Math.max(1,Math.ceil(text.length/size));
 return <section aria-label="固定方法完整原件分页"><p>完整原件保留{text.length}字符；每页最多{size}字符，仅分段阅读，不修改或省略原文。</p><div className="same-return-actions"><button disabled={page===0} onClick={()=>setPage(n=>n-1)}>上一页原件</button><span role="status">第{page+1}页 / 共{pages}页</span><button disabled={page+1>=pages} onClick={()=>setPage(n=>n+1)}>下一页原件</button></div><pre className="same-return-code">{text.slice(page*size,(page+1)*size)}</pre></section>;
}
export default function FixedMethodHandoff(){
 const[originalOpen,setOriginalOpen]=useState(false),[,refresh]=useState(0);
 const handoff=useWorkspaceSnapshot('quality.fixed-method.handoff.v1'),view=readFixedMethodHandoff(handoff?.reader),p=view.proof;
 return <main className="same-return-workspace"><header className="same-return-heading"><div><small>质量标准编制 · 方法接收</small><h1>{p?.row.method_name||'核对已签发的采样方法'}</h1></div><span className="badge">{view.status==='known'?'原件可读':view.status==='none'?'尚未交来原件':view.status==='restricted'?'当前读取受限':'原件状态待核'}</span></header><section className="surface same-return-panel">
 {!p?<p role="status">{view.status==='none'?'先沿工程方法任务完成签发，再由原任务交来本版原件。':view.status==='restricted'?'原任务或原件当前不可读，保留交接定位；恢复后重核，不新建方法或复制旧资料。':'原方法状态尚未确定，只核原任务，不当已具备新用途许可。'}</p>:<><dl className="same-return-facts"><div><dt>固定方法修订</dt><dd>第{p.row.revision_no}版 · {p.row.method_code}</dd></div><div><dt>方法当前状态</dt><dd>{p.available?'启用':'当前不可用于新任务'}</dd></div><div><dt>同编码后续修订</dt><dd>{p.latestForCode?'本版是当前已知最新修订':'已有后续修订，本原件仍保留'}</dd></div><div><dt>样件与破坏性</dt><dd>{p.row.destructive?'破坏性测量':'非破坏性测量'} · {p.row.sharing_allowed?'允许按原条件核共享':'不允许共享样件'}</dd></div><div><dt>许可器具</dt><dd>{p.instruments.length}项许可器具；有效校准仍在执行时核</dd></div><div><dt>签发与原批准</dt><dd>原签发回执、校验及批准链均随本版保留</dd></div></dl><p role="status">已收到本版检验方法，供质量岗核对。检验标准尚未编制；采样与检验须另行办理。</p><DesignTool title="固定方法接收的实现边界"><p>本地固定方法原件只读交接，正式系统契约采纳尚未完成；不发布检验标准、不补改旧任务、不放行实物。当前页面尚未接通引用本方法编制质量标准的入口。</p></DesignTool><div className="ui-panel"><div className="ui-panel-head"><h2>核固定内容与当前许可的边界</h2><span>3 条</span></div><p className="ui-hint">操作规程原修订、器具完整成员、方法固定内容与出生回执分别保留。</p><p className="ui-hint">历史报告过期不删除已发生的签发；新采样仍重核人员、校准、实样、批次和时间窗口。</p><p className="ui-hint">此交接只读，不交出原作者的写权限。</p></div><details open={originalOpen} onToggle={e=>setOriginalOpen(e.currentTarget.open)}><summary>查看本版方法、操作规程及签发依据</summary>{originalOpen&&<MethodOriginal proof={p}/>}</details></>}
 <div className="same-return-actions"><button onClick={()=>{setOriginalOpen(false);refresh(n=>n+1);}}>重新核本版原件</button><a className="button" href={view.returnHash||'#engineering-bundle'}>{view.returnHash==='#product-specification'?'返回原规格与方法接续':'返回原路线与方法接续'}</a><a className="button" href="#inspection">查看采样与检验办理</a></div></section></main>;
}
