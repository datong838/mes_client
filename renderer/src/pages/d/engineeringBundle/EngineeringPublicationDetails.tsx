// @ts-nocheck — 视觉稿移植
import {EngineeringPublishedBasisDispatch} from './EngineeringPublishedBasisInbox';
import React,{useEffect,useRef,useState} from 'react';
import {readLocalEngineeringBundlePublishedDetails} from './localEngineeringBundleLifecycle';
const kinds={spec_parameter:'规格参数',route_step:'工序步骤',bom_line:'用料明细',bom_resolution:'用料选择依据',quality_group:'工序检验分组',quality_group_plan:'检验方案',quality_standard:'检验标准来源'};
const roles={spec:'技术规格',route:'工艺路线',bom:'用料清单',quality:'检验标准'};
const errors={publication_read_denied:'当前不能读取发布明细。原发布记录保留，请恢复本次读取权限后重新核对。',published_result_not_received:'本次发布结果尚未收到。请先查询原整包办理结果。',publication_read_cursor_expired:'这次翻页依据已变化或到期，请重新读取所选类别，保留原发布记录。',published_mapping_integrity_mismatch:'本次发布记录与来源对应不完整，暂不展示明细；请由工程资料负责人核对原发布记录。'};
export default function EngineeringPublicationDetails({owner,taskView}){
 const [view,setView]=useState(null),[kind,setKind]=useState('all'),[error,setError]=useState(''),[busy,setBusy]=useState(false),running=useRef(false),resultFocus=useRef(null),readTrigger=useRef(null);
 useEffect(()=>{if(view||error)resultFocus.current?.focus({preventScroll:true});},[view,error]);
 useEffect(()=>{setView(null);setError('');},[owner,taskView]);
 const read=async(selected=kind,cursor=null)=>{if(running.current)return;running.current=true;setBusy(true);setError('');setView(null);try{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const next=readLocalEngineeringBundlePublishedDetails(owner,{kind:selected,pageSize:5,cursor});
  if(next.ok)setView(next);else setError(errors[next.state]||'未能读取本次发布明细，请重新核对当前权限和发布记录。');
 }catch{setError('当前未能读取发布明细，请保留原发布记录后重试。');}finally{running.current=false;setBusy(false);}};
 const choose=selected=>{setKind(selected);read(selected);};
 return <section className="eb-publication-details" aria-label="已发布工程资料来源查阅">
  <div className="emt-actions"><button ref={readTrigger} disabled={busy} onClick={()=>read()}>查看发布结果与原稿对应</button>{view&&<button disabled={busy} onClick={()=>{setView(null);setError('');readTrigger.current?.focus();}}>收起发布明细</button>}</div>
  {busy&&<p role="status">正在核对本次发布原记录与读取权限…</p>}{error&&<p ref={resultFocus} tabIndex={-1} role="alert">{error}</p>}
  {view&&<>
   <h4 ref={resultFocus} tabIndex={-1}>产品 {view.summary.productCode} · 已发布资料来源</h4>
   <p role="status">本次发布共有{view.summary.mappingCount}项来源对应，完整数量已核对。{view.summary.currentSource?'当前来源可读。':'当前来源已有变化；以下保留本次发布时的对应记录。'}</p>
   <details className="eb-publication-category-filter"><summary>按工程资料筛选（当前：{kind==='all'?'全部来源':kinds[kind]}）</summary>
   <div className="eb-publication-filters" role="group" aria-label="按工程资料筛选来源对应"><button disabled={busy} aria-pressed={kind==='all'} onClick={()=>choose('all')}>全部 · {view.summary.mappingCount}项</button>{Object.entries(kinds).map(([key,label])=><button key={key} disabled={busy} aria-pressed={kind===key} onClick={()=>choose(key)}>{label} · {view.summary.mappingCounts[key]}项</button>)}</div>
   </details>
   <p>{kind==='all'?'全部来源对应':kinds[kind]}共{view.page.total}项；{view.page.total?`当前显示第${view.page.from}至${view.page.to}项`:'此类别没有对应记录'}。</p>
   <div className="emt-table-scroll"><table className="eb-publication-mappings"><caption>本次发布采用的原稿与生成记录</caption><thead><tr><th scope="col">工程内容</th><th scope="col">原稿位置</th><th scope="col">已发布对应</th></tr></thead><tbody>{view.page.rows.map(row=><tr key={row.id}><td>{kinds[row.kind]}</td><td>{roles[row.source.role]}原稿 · 第{row.source.lineNo}行{row.source.parentLineNo!==null&&<small>所属检验分组：原稿第{row.source.parentLineNo}行</small>}</td><td>已建立{kinds[row.kind]}对应<details><summary>查看原稿与发布编号</summary><dl><dt>原稿修订编号</dt><dd>{row.source.draftRevisionId}</dd><dt>原稿行编号</dt><dd>{row.source.lineId}</dd><dt>{kinds[row.kind]}发布编号</dt><dd>{row.target.id}</dd></dl></details></td></tr>)}</tbody></table></div>
   <div className="emt-actions"><button disabled={busy||view.page.from<=1} onClick={()=>read()}>返回所选类别首页</button><button disabled={busy||!view.page.nextCursor} onClick={()=>read(kind,view.page.nextCursor)}>读取下一页来源对应</button><span>共{view.page.total}项，不以本页数量代替总数</span></div>
   <details className="eb-publication-identifiers"><summary>查看本次发布与四类工程版本编号</summary><dl><dt>本次发布编号</dt><dd>{view.summary.conversionId}</dd><dt>原发布回执编号</dt><dd>{view.summary.receiptId}</dd>{view.summary.formalRevisions.map(row=><React.Fragment key={row.role}><dt>{roles[row.role]}{row.revisionNo===null?'集':`第${row.revisionNo}版`}</dt><dd>{row.id}</dd></React.Fragment>)}</dl></details>
   <p className="eb-publication-read-time">本次查阅：{new Date(view.summary.readAt).toLocaleString('zh-CN')}。后续使用仍须核对各岗位当前权限与适用条件。</p>
  </>}
  <EngineeringPublishedBasisDispatch owner={owner}/>
  <section className="ui-panel" aria-label="发布后交给哪些岗位"><div className="ui-panel-head"><h2>发布后交给哪些岗位</h2><span>2 条</span></div><p className="ui-hint">计划岗位核对本次工程版本、生产来源及客户条件；质量岗位核对本版检验方案与实际检验任务。</p><p className="ui-hint">发布 ≠ 已生效：查阅或前往工作区不代表对方已接收，也不生成生产、检验或现场任务。</p></section>
 </section>;
}
