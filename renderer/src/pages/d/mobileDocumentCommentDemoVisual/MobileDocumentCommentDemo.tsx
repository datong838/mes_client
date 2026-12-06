// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './mobileDocumentCommentDemo.css';

const commentTodos=[
 {id:'doc008',no:'DOC-2026-008',name:'挤压作业指导书 · 第 2 版',note:'增加设备检查步骤，待补审阅意见',amount:'待补意见 2 条',amountNote:'第 2 版',owner:'工艺审核 周敏',status:'待审阅',tone:'warn'},
 {id:'doc012',no:'DOC-2026-012',name:'来料检验记录模板 · 第 1 版',note:'字段口径调整，待确认',amount:'待确认 1 项',amountNote:'第 1 版',owner:'质量审核 何工',status:'待审阅',tone:'info'},
 {id:'doc005',no:'DOC-2026-005',name:'设备日常点检卡 · 第 3 版',note:'本轮意见已确认',amount:'已确认 3 条',amountNote:'现行版',owner:'设备主管 陈工',status:'已确认',tone:'done'},
];

export default function MobileDocumentCommentDemo({onBack}){
 const [comment,setComment]=useState(''),[preview,setPreview]=useState(false),[type,setType]=useState('内容补充'),[active,setActive]=useState('doc008');
 const row=commentTodos.find(entry=>entry.id===active)||commentTodos[0];
 const pick=id=>{setActive(id);setComment('');setPreview(false);};
 return <main className="mobile-document-comment-demo"><header className="mdc-head"><div><p>文件工作 / 审阅意见</p><h1>填写审阅意见草稿</h1><span>查看文件修订并预览本次意见。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#document-journey')}>返回文件知识跟进</button></header>
 <p className="mdc-note">本次填写只形成意见草稿；不发送意见、不批准、不发布文件，也不改变文件版本或审阅状态。</p>
 <section className="mdc-todo"><div className="mdc-todo-head"><h2>我的审阅待办</h2><span>{commentTodos.length} 条</span></div><div className="mdc-todo-list">{commentTodos.map(entry=><button type="button" key={entry.id} aria-pressed={active===entry.id} onClick={()=>pick(entry.id)}><span className="ds-no">{entry.no}</span><span className="ds-name"><strong>{entry.name}</strong><small>{entry.note}</small></span><span className="ds-amount">{entry.amount}<small>{entry.amountNote}</small></span><span className="ds-owner">{entry.owner}</span><span className={`ds-state${entry.tone?` is-${entry.tone}`:''}`}>{entry.status}</span></button>)}</div></section>
 <section className="mdc-panel"><div className="mdc-title"><div><p className="mdc-kicker">{row.no} · {row.amountNote}</p><h2>{row.name}</h2></div><span>{row.status}</span></div><div className="mdc-change"><strong>本次修订</strong><p>增加挤压设备检查步骤，并补充异常交接说明。</p></div><label className="mdc-field">意见类型<select value={type} onChange={event=>{setType(event.target.value);setPreview(false);}}><option>内容补充</option><option>文字修订</option><option>资料待核</option><option>其他</option></select></label><label className="mdc-field">审阅意见<textarea value={comment} onChange={event=>{setComment(event.target.value);setPreview(false);}} placeholder="例如：请补充设备检查频次" rows={4}/></label><button className="mdc-primary" type="button" onClick={()=>setPreview(true)}>预览审阅意见</button>{preview&&!comment.trim()&&<div className="mdc-warning" role="alert">请先填写审阅意见。</div>}</section>
 <section className="mdc-panel" aria-live="polite"><h2>意见草稿预览</h2>{preview&&comment.trim()?<><p>请核对文件版本和意见内容。</p><div className="mdc-preview"><strong>{row.no} · {row.name} · {row.amountNote}</strong><p>文件状态：{row.status}</p><p>意见类型：{type}</p><p>审阅意见：{comment}</p><small>草稿，不会发送。</small></div><div className="mdc-next"><strong>下一步</strong><p>审阅人员在实际工作区重新选择文件及版本，按流程办理。</p></div></>:<div className="mdc-empty"><strong>尚无预览</strong><p>填写审阅意见后点击“预览审阅意见”。</p></div>}</section>
 <section className="ds-card mdc-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>草稿 ≠ 已发送</strong><p>预览内容只是草稿；意见未发出前，文件仍处于待审阅状态。</p></li><li className="ds-notice is-warn"><strong>意见不改变文件版本</strong><p>填写意见不会生成新版本，也不会把第 2 版改成已生效。</p></li><li className="ds-notice is-info"><strong>清洁 ≠ 发布</strong><p>文档完成清洁检查后仍需独立审阅，才可能按流程发布。</p></li><li className="ds-notice is-warn"><strong>缺项不默认补齐</strong><p>意见缺少对象或版本时留在待办，不默认写入最近一次办理。</p></li></ul></section></main>;
}
