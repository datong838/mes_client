// @ts-nocheck — 视觉稿移植（九十六节）
import React,{useState} from 'react';
import {useTnetSummary} from '../../../components/visualShared/useTnetSummary';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './documentTaskRoute.css';
import {useDocReviewTasks, reviewStatusLabel} from './useDocReviewTasks';

// 2026-12-14（P16 §34）：原来 routeTodos=[]，整页早退成「暂无文档任务」。
// 而 GET page/knowledgeTask 实测有 18 条真待审文档（docFileDetails fileState='待审'，
// 流程 2023050001），并带 POST accept/reject 写端点 —— 有服务有数据却零端面。
// 现在待办改为读真端点；18 条进列表，可逐条接受或驳回（驳回必填原因）。

const steps = [
  {id:'document-review', number:'01', label:'文件审阅', title:'审阅文件修订', description:'选择文件，核对修订、审阅和发布情况。', action:'进入文件审阅工作区'},
  {id:'knowledge-wiki', number:'02', label:'岗位知识', title:'阅读岗位知识文章', description:'选择知识文章，核对来源、版本和适用范围。', action:'进入岗位知识工作区'},
  {id:'order-assist-demo', number:'03', label:'MES 助理', title:'向 MES 助理提问', description:'在对话中 @MES助理，询问工作中需要核对的事项。', action:'打开 MES 助理'},
  {id:'controlled-output', number:'04', label:'报表与受控输出', title:'核对模板与输出', description:'选择报表或模板，核对内容并查看输出事项。', action:'进入受控输出工作区'},
];
const detailByStep = {
  'document-review': {items:['文件名称、现行版本与修订内容','审阅意见、责任人和当前状态'], next:'核对修订和审阅意见后，进入文件审阅工作区继续查看。'},
  'knowledge-wiki': {items:['文章内容、来源文件与版本','适用岗位及待审阅事项'], next:'核对来源和适用岗位后，进入岗位知识工作区查看文章。'},
  'order-assist-demo': {items:['准备要询问的业务问题','结合回答中的资料来源继续核对'], next:'打开对话并 @MES助理 提问，结合工作区资料核对回答。'},
  'controlled-output': {items:['报表名称、模板版本和数据范围','输出记录的生成时间与状态'], next:'核对模板和输出范围后，进入受控输出工作区查看记录。'},
};
const checks = [['batch','文件名称与修订版本'],['standard','知识文章或需要询问的问题'],['sample','报表或模板资料']];
export default function DocumentTaskRoute({onOpen,onBack}) {
  const sum = useTnetSummary('/api/tnet/page/documentTaskRoute?pageSize=1', (d) => `单据任务（新表 documentTask）${d.total ?? 0} 条；下方待办来自老库真实待审文档，两者不混算。`);
  const review = useDocReviewTasks();
  const [rejectFor,setRejectFor] = useState('');
  const [rejectReason,setRejectReason] = useState('');
  // 待审文档 → 待办行（字段全部来自真端点，不编造编号、人名与数量）
  const routeTodos = review.tasks.map(t => {
    const st = reviewStatusLabel(t.status);
    return {
      id: t.id,
      no: t.id,
      name: t.caption || t.fileName || '(无标题)',
      note: `${t.fileName || '文件名未取得'} · 流程 ${t.flowId || '—'}`,
      amount: t.version ? `${t.version} 版` : '版本未取得',
      amountNote: t.uploadedAt ? t.uploadedAt.slice(0, 19) : '上传时间未取得',
      owner: t.publishedBy ? `发布人工号 ${t.publishedBy}` : '发布人未取得',
      status: st.text,
      tone: st.tone,
      raw: t,
    };
  });
  const [ready,setReady] = useWorkspaceState('document-route-preparation',{});
  const [active,setActive] = useState('doc008');
  const count = checks.filter(([id])=>ready[id]).length;
  const row = routeTodos.find(entry=>entry.id===active)||routeTodos[0]||null;
  if (!row) { return <main className="dtr-page"><section className="surface" style={{padding:18}}><h2>{review.loading?'正在读取待审文档…':'暂无文档任务'}</h2><p role="status">{review.loading?'正在从 page/knowledgeTask 读取待审文档清单。':review.error?`待审文档读取失败（${review.error}）；本页不展示任何本地任务。`:'现有数据没有待审文档（docFileDetails 无「待审」记录），本页保留任务路由骨架，不预置示例任务。'}</p></section></main>; }

  return <main className="document-route" aria-labelledby="document-route-title">
    <p className="document-route-note" role="note">{sum.loading?'正在读取单据任务…':sum.error?`读取失败：${sum.error}`:sum.text}</p>
    <header className="document-route-header"><div><p className="document-route-eyebrow">文控工作台 / 文件、知识、助理与输出</p><h1 id="document-route-title">文件审阅、岗位知识与受控输出</h1><p>选择当前要办理的事项，也可向 MES 助理提问。</p></div>{onBack&&<button type="button" className="document-route-back" onClick={onBack}>返回我的工作</button>}</header>
    <section className="document-route-summary"><div><span>当前对象</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>数量 / 读数</span><strong>{row.amount}</strong><small>{row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>准备 {count} / {checks.length} 项</small></div><div><span>状态</span><strong>{row.status}</strong><small>待办 {routeTodos.length} 条</small></div></section>
    <section className="document-route-todo"><div className="document-route-todo-head"><h2>当前待办</h2><span>{routeTodos.length} 条</span></div><div className="document-route-todo-list">{routeTodos.map(entry=><button type="button" key={entry.id} aria-pressed={active===entry.id} onClick={()=>setActive(entry.id)}><span className="document-route-no">{entry.no}</span><span className="document-route-name"><strong>{entry.name}</strong><small>{entry.note}</small></span><span className="document-route-amount">{entry.amount}<small>{entry.amountNote}</small></span><span className="document-route-owner">{entry.owner}</span><span className={`document-route-state is-${entry.tone}`}>{entry.status}</span></button>)}</div></section>
    <section className="document-route-todo" aria-label="评审办理">
      <div className="document-route-todo-head"><h2>当前选中任务的办理</h2><span>{row.status}</span></div>
      <p className="document-route-note" style={{margin:'0 0 10px'}}>
        当前：{row.no} · {row.name}（{row.amount}）。接受表示领取这条评审任务；驳回必须写原因，原因会随任务一起留存。
        只有「待审」的任务可以接受或驳回，已处理的任务只读。
      </p>
      {row.status==='待审' ? <>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
          <button type="button" className="document-route-chat" style={{width:'auto',minHeight:36,margin:0,padding:'8px 16px'}} disabled={review.accepting===row.id} onClick={()=>void review.accept(row.id)}>
            {review.accepting===row.id?'提交中…':'接受任务'}
          </button>
          <button type="button" className="document-route-back" onClick={()=>{setRejectFor(rejectFor===row.id?'':row.id);setRejectReason('');}}>
            {rejectFor===row.id?'取消驳回':'驳回'}
          </button>
        </div>
        {rejectFor===row.id && <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:8}}>
          <input aria-label="驳回原因" placeholder="填写驳回原因（必填）" value={rejectReason} onChange={e=>setRejectReason(e.target.value)} style={{flex:'1 1 260px',minHeight:36,border:'1px solid #cedcf2',borderRadius:8,padding:'6px 10px',font:'inherit',fontSize:13}} />
          <button type="button" className="document-route-chat" style={{width:'auto',minHeight:36,margin:0,padding:'8px 16px'}} disabled={review.accepting===row.id} onClick={async()=>{await review.reject(row.id,rejectReason);setRejectFor('');setRejectReason('');}}>
            {review.accepting===row.id?'提交中…':'确认驳回'}
          </button>
        </div>}
      </> : <p className="document-route-note" style={{margin:0}}>这条任务已处理（{row.status}），不再重复提交{row.raw.rejectReason?`；驳回原因：${row.raw.rejectReason}`:''}。</p>}
      {review.message && <p className="document-route-note" role="status" style={{margin:'10px 0 0'}}>{review.message}</p>}
    </section>
    <details className="document-route-prepare"><summary><span><strong>办理前准备</strong><small>文件、问题与模板资料</small></span><b>{count} / {checks.length} 项已勾选</b></summary><div><p>根据手头资料勾选，方便进入工作区前检查。</p><ul>{checks.map(([id,label])=><li key={id}><label><input type="checkbox" checked={!!ready[id]} onChange={event=>setReady(previous=>({...previous,[id]:event.target.checked}))}/><span>{label}</span></label></li>)}</ul><small>勾选仅用于整理准备情况，进入工作区后仍需选择并核对具体资料。</small></div></details>
    <div className="document-route-note"><strong>进入后选择资料</strong><span>各工作区分别选择并核对资料，此处不显示具体文件状态。</span></div>
    <section className="document-route-flow" aria-label="文控工作入口">{steps.map(step=><article className="document-route-card" key={step.id}><span className="document-route-number">{step.number}</span><p className="document-route-eyebrow">{step.label}</p><h2>{step.title}</h2><span className="document-route-status">{step.id==='order-assist-demo'?'进入对话':'进入后核对'}</span><p>{step.description}</p><details className="document-route-details"><summary>查看核对资料和下一步</summary><ul>{detailByStep[step.id].items.map(item=><li key={item}>{item}</li>)}</ul><p><strong>下一步：</strong>{detailByStep[step.id].next}</p></details><div className="document-route-check">{step.id==='order-assist-demo'?'在对话中输入具体问题':'进入工作区后重新选择对应资料'}</div>{step.id==='order-assist-demo'?<button type="button" className="document-route-chat" onClick={()=>window.dispatchEvent(new Event('mes-chat-open'))}>{step.action}<span aria-hidden="true">→</span></button>:<a href={`#${step.id}`} onClick={()=>onOpen?.(step.id)}>{step.action}<span aria-hidden="true">→</span></a>}</article>)}</section>
    <aside className="document-route-next"><strong>继续办理</strong><p>文件、岗位知识和输出资料请分别选择并核对；业务问题可在对话中 @MES助理 提问。</p></aside>
    <section className="document-route-exceptions"><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p><ul><li><strong>进入 ≠ 已办理</strong><span>从本页进入工作区只完成跳转；资料仍需在对应工作区重新选择和核对。</span></li><li><strong>清洁 ≠ 发布</strong><span>文件完成清洁检查后仍需独立审阅，才可能按流程发布。</span></li><li><strong>文章 ≠ 真实事实</strong><span>岗位知识文章供岗位参考，来源变化时保留旧版，不覆盖已生效内容。</span></li><li><strong>汇总不越权</strong><span>本页只列本岗位可见的待办；跨岗位数据不在此汇总，也不会自动带入。</span></li></ul></section>
  </main>;
}
