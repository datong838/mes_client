// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {DocumentSurface, DocumentSplit, DocumentQueue, DocumentPanel, DocumentNotices, DocumentFacts, DocumentPreview, DocumentActions} from './documentSurface';
import '../orderJourneyVisual/orderJourney.css';
import './documentJourney.css';
import '../qualityJourneyVisual/qualityJourney.css';

const steps=[
 {id:'review',number:'01',name:'文件审阅',state:'待查看',owner:'文控员 林工',title:'查看文件与审阅资料',detail:'在文件工作区选择文件，查看版本和审阅情况。',facts:[['文件','挤压作业指导书'],['文件编号','DOC-2026-008'],['责任岗位','文控员 林工']],href:'#document-review',action:'进入文件审阅'},
 {id:'knowledge',number:'02',name:'知识文章',state:'待核对',owner:'知识维护员 周工',title:'查看岗位知识文章',detail:'在岗位知识库选择文章，查看内容和适用岗位。',facts:[['文章','挤压作业指导'],['适用岗位','现场班组'],['责任岗位','知识维护员 周工']],href:'#knowledge-wiki',action:'进入岗位知识库'},
 {id:'reading',number:'03',name:'本人阅读',state:'待查看',owner:'现场班组 李贵',title:'查看本人阅读资料',detail:'在知识库查看文章和本人阅读确认内容。',facts:[['文章','挤压作业指导'],['阅读情况','待查看'],['责任岗位','现场班组 李贵']],href:'#knowledge-wiki',action:'查看岗位知识'},
 {id:'output',number:'04',name:'受控输出',state:'待核对',owner:'文控员 林工',title:'查看文件与报表输出',detail:'在受控输出工作区选择模板或输出记录。',facts:[['输出资料','待选择'],['输出记录','待查看'],['责任岗位','文控员 林工']],href:'#controlled-output',action:'进入受控输出'},
];

const todo=[
 {id:'doc008',no:'DOC-2026-008',name:'挤压作业指导书 · 第 2 版',note:'新增设备检查与异常交接说明，待独立审阅',amount:'待审阅 1 项',amountNote:'修订 1 处',owner:'文控员 林工',status:'待审阅',tone:'info'},
 {id:'doc012',no:'DOC-2026-012',name:'模具交接作业指导书 · 第 3 版',note:'文字修订待核对，生效范围尚未确认',amount:'待核对 2 处',amountNote:'未生效',owner:'文控员 林工',status:'待核对',tone:'warn'},
 {id:'kb021',no:'KB-2026-021',name:'挤压岗位知识 · 交班要点',note:'文章待审阅，尚未进入生效范围',amount:'待审阅 1 篇',amountNote:'未发布',owner:'知识维护员 周工',status:'待审阅',tone:'warn'},
 {id:'kb018',no:'KB-2026-018',name:'时效岗位知识 · 温控参数',note:'来源文件已变更，原文章待重新核对',amount:'失效待复核 1 篇',amountNote:'旧版保留',owner:'知识维护员 周工',status:'来源变化',tone:'danger'},
 {id:'lot0718',no:'LOT-2026-0718',name:'生产日报 · 2026 年 11 月',note:'模板已选，等待范围确认后输出',amount:'待确认范围 2 项',amountNote:'未生成',owner:'文控员 林工',status:'未生成',tone:'warn'},
 {id:'imp0442',no:'IMP-2026-0442',name:'物料主数据导入 · 6063 铝棒',note:'2 行缺计量单位，逐行修正待提交',amount:'待修正 2 行',amountNote:'共 48 行',owner:'数据管理员 吴敏',status:'待修正',tone:'danger'},
];

export default function DocumentJourney({onOpen,onBack}){
 const [selected,setSelected]=useWorkspaceState('document-journey-selected','review');
 const [active,setActive]=useWorkspaceState('document-journey-todo','doc008');
 const current=steps.find(step=>step.id===selected)||steps[0];
 const row=todo.find(item=>item.id===active)||todo[0];
 return <DocumentSurface
  eyebrow="文件工作台 / 文件与知识跟进"
  title="文件与岗位知识跟进"
  lead="文件 2 份 / 知识 2 篇 · 待审阅 2 项 · 导入待修正 2 行 · 数据截至 2026-11-14 09:20"
  meta={["责任岗：文控员 林工","范围：一厂 · 文件 2 份 / 知识 2 篇","数据截至 2026-11-14 09:20"]}
  back={{href:"#workbench",label:"返回我的工作"}}
  summary={[
   {label:"待审阅文件",value:"2 份",note:"DOC-2026-008 等",tone:"info"},
   {label:"待核对知识",value:"2 篇",note:"KB-2026-021 待审阅",tone:"warn"},
   {label:"导入待修正",value:"2 行",note:"IMP-2026-0442",tone:"danger"},
   {label:"受控输出",value:"0 份",note:"范围未确认，未生成",tone:"warn"},
  ]}>
  <DocumentSplit
   main={<>
    <DocumentQueue title="我的文控待办" note="点选一行查看该单据的对象、数量与责任岗。" rows={todo} value={active} onChange={setActive} columns={["单号","对象","数量 / 状态","责任岗","当前状态"]} footer="待办数量按单据统计；审阅、修正与发布分别办理，不因查看而完成。" />
    <DocumentPanel title="办理环节" note="环节 4 步 · 当前单据 6 项 · 责任岗 文控员 林工" aside={<span className="ds-count">{current.owner}</span>}>
     <div className="ds-actions" role="tablist" aria-label="文控环节">
      {steps.map(item=><button key={item.id} type="button" role="tab" aria-selected={selected===item.id} className={`ds-btn${selected===item.id?"":" is-ghost"}`} onClick={()=>setSelected(item.id)}>{item.number} · {item.name}</button>)}
     </div>
     <DocumentFacts rows={[
      ["当前单据",`${row.no} · ${row.name}`],
      ["当前待办",`${row.amount}（${row.amountNote}）`],
      ["责任岗",row.owner],
      ["环节责任岗",current.owner],
      ["本步说明",current.detail],
      ["本步不能代替","文件清洁≠发布；文章≠真实事实；汇总不越权。"],
     ]} />
     <DocumentPreview title="工作区办理预览" note="按单号重新选择文件、文章或导入批次" rows={[
      ["文件审阅","核对修订内容与审阅意见后交审阅岗位；查看不等于发布"],
      ["岗位知识","核对来源与适用岗位后交审阅；文章进入生效范围前仍不是岗位依据"],
      ["受控输出","先确认范围与模板，再生成输出；范围未确认前不生成文件"],
     ]} />
     <DocumentActions>
      <a className="ds-btn" href={current.href} onClick={()=>onOpen?.(current.href.slice(1))}>{current.action}</a>
      <a className="ds-btn is-ghost" href="#document-review-demo">查看文件修订对照</a>
     </DocumentActions>
    </DocumentPanel>
   </>}
   side={<>
    <DocumentPanel title="当前单据" note="只显示本岗位可读字段。">
     <DocumentFacts rows={[
      ["单号",row.no],
      ["对象",row.name],
      ["说明",row.note],
      ["数量 / 状态",`${row.amount}（${row.amountNote}）`],
      ["责任岗",row.owner],
      ["当前状态",row.status],
     ]} />
    </DocumentPanel>
    <DocumentNotices title="例外与结果" items={[
     {title:"文件清洁 ≠ 发布",text:"DOC-2026-012 完成文字清洁与格式核对，仍未发布；生效版本仍为上一版。",tone:"warn"},
     {title:"文章 ≠ 真实事实",text:"KB-2026-021 是岗位指引文本，不是设备实际参数；实际值以现场计量与检验记录为准。",tone:"danger"},
     {title:"管理员不默认看工资",text:"账号与角色范围页默认不展示工资明细；需单独授权与单独选择范围后才可读。",tone:"danger"},
     {title:"导入逐行修正与恢复",text:"IMP-2026-0442 保留原上传批次，可逐行修正后重新提交；未确认前不写入主数据，可整批恢复。",tone:"info"},
     {title:"输出范围未确认不生成",text:"LOT-2026-0718 车间范围与模板尚未确认，未生成任何文件，也不下发指标。",tone:"warn"},
    ]} />
    <DocumentPanel title="相关办理" note="共 8 条 · 按单号分别打开">
     <div className="qj-table-wrap"><table className="qj-table"><thead><tr><th>单据号</th><th>办理事项</th><th>责任岗</th><th>操作</th></tr></thead><tbody>{[['DOC-2026-008','文件修订对照','文控员 林工','#document-review-demo'],['DOC-2026-012','填写修订草稿','文控员 林工','#document-revision-draft-demo'],['DOC-2026-008','移动端审阅意见','文控员 林工','#mobile-document-comment-demo'],['KB-2026-021','知识文章草稿','知识维护员 周工','#wiki-draft-demo'],['KB-2026-018','知识适用范围','知识维护员 周工','#knowledge-scope-demo'],['LOT-2026-0718','报表输出预览','文控员 林工','#report-output-review-demo'],['RULE-2026-003','规则草稿与试算','文控员 林工','#rule-review-demo'],['IMP-2026-0442','物料导入预览','数据管理员 吴敏','#import-preview-demo']].map(([no,name,owner,href])=><tr key={href}><td data-label="单据号"><strong>{no}</strong></td><td data-label="办理事项">{name}</td><td data-label="责任岗">{owner}</td><td data-label="操作"><a className="qj-link" href={href}>打开 →</a></td></tr>)}</tbody></table></div>
    </DocumentPanel>
   </>}/>
  </DocumentSurface>;
}
