// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {DocumentSurface, DocumentSplit, DocumentQueue, DocumentPanel, DocumentNotices, DocumentFacts, DocumentPreview, DocumentActions} from './documentSurface';
import '../orderJourneyVisual/orderJourney.css';
import './documentJourney.css';
import '../qualityJourneyVisual/qualityJourney.css';
import {useDocumentJourney, describeDocumentJourney} from './useDocumentJourney';

// 四个办理环节：只说明岗位分工，不再挂具体单据号与人名（单据一律按待办选择）。
const steps=[
 {id:'review',number:'01',name:'文件审阅',state:'待查看',owner:'文控岗',title:'查看文件与审阅资料',detail:'在文件工作区选择文件，查看版本和审阅情况。',facts:[['文件','按待办选择'],['文件编号','按待办选择'],['责任岗位','文控岗']],href:'#document-review',action:'进入文件审阅'},
 {id:'knowledge',number:'02',name:'知识文章',state:'待核对',owner:'知识维护岗',title:'查看岗位知识文章',detail:'在岗位知识库选择文章，查看内容和适用岗位。',facts:[['文章','按知识库选择'],['适用岗位','按文章范围'],['责任岗位','知识维护岗']],href:'#knowledge-wiki',action:'进入岗位知识库'},
 {id:'reading',number:'03',name:'本人阅读',state:'待查看',owner:'现场班组',title:'查看本人阅读资料',detail:'在知识库查看文章和本人阅读确认内容。',facts:[['文章','按知识库选择'],['阅读情况','本人阅读确认'],['责任岗位','现场班组']],href:'#knowledge-wiki',action:'查看岗位知识'},
 {id:'output',number:'04',name:'受控输出',state:'待核对',owner:'文控岗',title:'查看文件与报表输出',detail:'在受控输出工作区选择模板或输出记录。',facts:[['输出资料','按模板选择'],['输出记录','受控输出记录'],['责任岗位','文控岗']],href:'#controlled-output',action:'进入受控输出'},
];

const EMPTY_ROW={id:'',no:'—',name:'现有数据没有文件',note:'',amount:'—',amountNote:'',owner:'—',status:'无记录',tone:'info'};

function toneOf(state){return state==='已审'?'done':state==='待审'?'warn':'info';}

export default function DocumentJourney({onOpen,onBack}){
 const data=useDocumentJourney();
 const todo=data.files.map(f=>({id:f.id,no:f.id,name:f.caption||'(无标题)',note:f.fileName,amount:`${f.version||'—'} 版`,amountNote:f.uploadedAt,owner:f.publishedBy?(f.publishedByMatched&&f.publishedByName?`${f.publishedBy} ${f.publishedByName}`:`${f.publishedBy} · 员工主数据未收录`):'—',status:f.state||'未标',tone:toneOf(f.state)}));
 const [selected,setSelected]=useWorkspaceState('document-journey-selected','review');
 const [active,setActive]=useWorkspaceState('document-journey-todo',todo[0]?.id||'');
 const current=steps.find(step=>step.id===selected)||steps[0];
 const row=todo.find(item=>item.id===active)||todo[0]||EMPTY_ROW;
 const n2=v=>Number(v||0).toLocaleString('zh-CN');
 const latest=data.latestUpload||'—';
 return <DocumentSurface
  eyebrow="文件工作台 / 文件与知识跟进"
  title="文件与岗位知识跟进"
  lead={`文件 ${n2(data.files.length)} 份（待审 ${n2(data.pending)} / 已审 ${n2(data.reviewed)}）· 知识 ${n2(data.articles)} 篇 · 受控输出 ${n2(data.outputJobs)} 条 · 数据截至 ${latest}`}
  meta={[`站点：${data.siteName||'未取得'}`,`来源：现有数据 docFileDetails ${n2(data.files.length)} 行`,`数据截至 ${latest}`]}
  back={{href:"#workbench",label:"返回我的工作"}}
  summary={[
   {label:"待审文件",value:`${n2(data.pending)} 份`,note:"按 fileState=待审",tone:"info"},
   {label:"已审文件",value:`${n2(data.reviewed)} 份`,note:"按 fileState=已审",tone:"done"},
   {label:"知识文章",value:`${n2(data.articles)} 篇`,note:"kb_article 无文章",tone:"warn"},
   {label:"受控输出",value:`${n2(data.outputJobs)} 条`,note:"范围未确认，未生成",tone:"warn"},
  ]}>
  <section className="execution-current-step" role="status" aria-label="现有数据文件与知识口径">
   <strong>{describeDocumentJourney(data)}</strong>
   <p>文件清单、版本与审阅状态都是现有数据真行；知识与受控输出在现有数据为 0，本页不预置条目。</p>
  </section>
  <DocumentSplit
   main={<>
    <DocumentQueue title="我的文控待办" note="点选一行查看该文件的版本、上传人与当前状态。" rows={todo} value={active} onChange={setActive} columns={["单号","对象","数量 / 状态","责任岗","当前状态"]} footer="待办按真文件行统计；审阅、修正与发布分别办理，不因查看而完成。" />
    <DocumentPanel title="办理环节" note={`环节 4 步 · 当前文件 ${n2(todo.length)} 项 · 责任岗 ${current.owner}`} aside={<span className="ds-count">{current.owner}</span>}>
     <div className="ds-actions" role="tablist" aria-label="文控环节">
      {steps.map(item=><button key={item.id} type="button" role="tab" aria-selected={selected===item.id} className={`ds-btn${selected===item.id?"":" is-ghost"}`} onClick={()=>setSelected(item.id)}>{item.number} · {item.name}</button>)}
     </div>
     <DocumentFacts rows={[
      ["当前文件",`${row.no} · ${row.name}`],
      ["当前状态",`${row.amount}（${row.amountNote||'—'}）`],
      ["责任岗",row.owner],
      ["环节责任岗",current.owner],
      ["本步说明",current.detail],
      ["本步不能代替","文件清洁≠发布；文章≠真实事实；汇总不越权。"],
     ]} />
     <DocumentPreview title="工作区办理预览" note="按文件重新选择文件、文章或导入批次" rows={[
      ["文件审阅","核对修订内容与审阅意见后交审阅岗位；查看不等于发布"],
      ["岗位知识","核对来源与适用岗位后交审阅；文章进入生效范围前仍不是岗位依据"],
      ["受控输出","先确认范围与模板，再生成输出；范围未确认前不生成文件"],
     ]} />
     <DocumentActions>
      <a className="ds-btn" href={current.href} onClick={()=>onOpen?.(current.href.slice(1))}>{current.action}</a>
      <a className="ds-btn is-ghost" href="#document-review">查看文件修订对照</a>
     </DocumentActions>
    </DocumentPanel>
   </>}
   side={<>
    <DocumentPanel title="当前文件" note="只显示本岗位可读字段。">
     <DocumentFacts rows={[
      ["文件编号",row.no],
      ["标题",row.name],
      ["文件名",row.note||'—'],
      ["版本 / 上传",`${row.amount}（${row.amountNote||'—'}）`],
      ["上传人（工号）",row.owner],
      ["当前状态",row.status],
     ]} />
    </DocumentPanel>
    <DocumentNotices title="例外与结果" items={[
     {title:"文件清洁 ≠ 发布",text:"审阅完成只推进文件状态，不等于发布生效；生效版本仍按发布记录核，旧版保留可查。",tone:"warn"},
     {title:"文章 ≠ 真实事实",text:"知识文章是岗位指引文本，不是设备实际参数；实际值以现场计量与检验记录为准。",tone:"danger"},
     {title:"管理员不默认看工资",text:"账号与角色范围页默认不展示工资明细；需单独授权与单独选择范围后才可读。",tone:"danger"},
     {title:"同一流程号多份原件",text:"同一 docFlowId 下按文件序号区分原件，版本全部 A0；版本号相同不代表内容相同，须按文件名单份核对。",tone:"info"},
     {title:"输出范围未确认不生成",text:"受控输出任务在现有数据为 无记录；范围与模板未确认前不生成任何文件，也不下发指标。",tone:"warn"},
    ]} />
    <DocumentPanel title="相关办理" note={`共 ${n2(todo.length)} 条 · 按文件打开`}>
     <div className="qj-table-wrap"><table className="qj-table"><thead><tr><th>文件编号</th><th>办理事项</th><th>责任岗</th><th>操作</th></tr></thead><tbody>{todo.slice(0,8).map(item=><tr key={item.id}><td data-label="文件编号"><strong>{item.no}</strong></td><td data-label="办理事项">{item.name}</td><td data-label="责任岗">{item.owner}</td><td data-label="操作"><a className="qj-link" href="#document-review">打开 →</a></td></tr>)}</tbody></table></div>
    </DocumentPanel>
   </>}/>
  </DocumentSurface>;
}
