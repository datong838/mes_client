// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './moldRepairDemo.css';

const stages = [
  {id:'repair',label:'返修',status:'维修完成 · 待复验',title:'查看返修记录',detail:'返修单 WX-2026-072：工作带修整与清洁已做完，模具在模具维修间 B-1 台位，由维修人员陈志强跟进；维修完成只说明维修工序结束。',role:'模具维修人员 陈志强',next:'交质量与模具管理岗位核对维修记录并安排复验。'},
  {id:'retest',label:'复验',status:'待复验',title:'查看复验准备',detail:'维修后的尺寸与试用情况尚待复验，需记录实际测量值后再判断。',role:'质量员 周敏 / 模具管理员 张建国',next:'核对复验资料并记录实际结果；结果未出前不恢复生产。'},
  {id:'qualification',label:'资格确认',status:'待确认',title:'查看生产资格',detail:'当前未记录复验结论，生产资格仍待确认；即便复验合格，资格也要单独办理。',role:'模具管理员 张建国 / 质量员 周敏',next:'按复验结果核对适用范围与资格，不能仅凭维修完成恢复生产。'},
];

export default function MoldRepairDemo() {
  const [selected,setSelected] = useWorkspaceState('mold-repair-selected','repair');
  const [notes,setNotes] = useWorkspaceState('mold-repair-notes',{}),[preview,setPreview] = useWorkspaceState('mold-repair-preview','');
  const current = stages.find(item=>item.id===selected);
  return <main className="mrd2-page">
    <header className="mrd2-header"><div><p>模具工作 / 返修与再评估</p><h1>查看模具返修与资格</h1><span>分别查看维修、复验和生产资格的跟进情况。</span></div><a href="#tooling-journey">返回模具跟进</a></header>
    <div className="mrd2-notice">以下为本页业务资料，不提交返修记录，也不改变模具资格。</div>
    <section className="mrd2-summary"><div><span>模具编号</span><strong>MJ-2026-031</strong><small>6063 型材 · 返修单 WX-2026-072</small></div><div><span>维修进度</span><strong>维修完成 · 待复验</strong><small>模具维修间 B-1 台位 · 累计使用 8,000 次</small></div><div><span>生产资格</span><strong>待确认</strong><small>复验结果尚待核对</small></div></section>
    <div className="mrd2-layout"><section className="mrd2-card"><h2>选择查看环节</h2><p>维修、复验和资格分别查看。</p><div className="mrd2-options" aria-label="返修跟进环节">{stages.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="mrd2-reminder"><strong>返修完成不等于复验合格</strong><p>复验合格与资格恢复要另行确认，维修记录只说明工序已做。</p></div></section>
      <section className="mrd2-card mrd2-detail" aria-live="polite"><div className="mrd2-detail-head"><div><p className="mrd2-kicker">模具 MJ-2026-031 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><div className="mrd2-description"><strong>当前情况</strong><p>{current.detail}</p><details className="mrd2-stage-detail"><summary>查看{current.label}核对事项</summary>{current.id==='repair'?<dl><div><dt>维修内容</dt><dd>工作带修整与清洁</dd></div><div><dt>维修位置</dt><dd>模具维修间 B-1 台位</dd></div></dl>:current.id==='retest'?<dl><div><dt>尺寸复验</dt><dd>待核对</dd></div><div><dt>试用情况</dt><dd>待复验，不预填结果</dd></div></dl>:<dl><div><dt>复验结论</dt><dd>尚未记录</dd></div><div><dt>生产资格</dt><dd>待确认，未恢复</dd></div></dl>}</details></div><dl className="mrd2-facts"><div><dt>后续岗位</dt><dd>{current.role}</dd></div><div><dt>下一步</dt><dd>{current.next}</dd></div></dl><details className="mrd2-followup" key={current.id}><summary>填写{current.label}跟进说明</summary><label>跟进说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));setPreview('');}} placeholder="填写待核事项" /></label><button type="button" onClick={()=>setPreview(current.id)}>预览跟进说明</button>{preview===current.id&&<div role="status"><strong>{current.label} · 待核对</strong><p>{notes[current.id]?.trim()||'尚未填写说明'}</p><small>只供查看，不提交记录或改变资格。</small></div>}</details><div className="mrd2-note"><strong>资格状态需单独核对</strong><p>本页不提交复验结论，也不代表模具已恢复生产资格。</p></div><div className="mrd2-related"><a href="#mold-trial-demo">查看试模记录 →</a><a href="#mobile-mold-handoff-demo">查看移动交接记录 →</a><a href="#tooling">查看模具工作区 →</a></div><small className="mrd2-hint">相关页面资料独立，不自动关联本次返修。</small><small className="mrd2-hint">进入工作区后请重新选择模具，页面不会自动带入。</small></section></div>
  </main>;
}
