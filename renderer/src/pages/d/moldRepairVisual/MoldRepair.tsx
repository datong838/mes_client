// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useEffect,useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './moldRepair.css';

// 2026-12-10 Q68：原来写死模具 MJ-2026-031、返修单 WX-2026-072、维修工陈志强 / 质量员周敏 / 模具管理员张建国、
// 维修间 B-1 台位、累计使用 8,000 次。实测 mold 10,924 副全部 pending_qualification，
// mold_maintenance / mold_maintenance_event / mold_life_event / mold_use 全 0 行 —— 一次返修、复验、资格确认都没办过。
const stages = [
  {id:'repair',label:'返修',status:'无返修记录',title:'查看返修记录',detail:'库内没有返修单：模具维修表 无记录，维修完成与否无从核对。本环节只说明「维修完成」的边界，不代表任何一副模具已修好。',role:'模具维修岗（未分配）',next:'先在维修工作区登记实际返修，再回本页核对维修记录。'},
  {id:'retest',label:'复验',status:'无复验记录',title:'查看复验准备',detail:'维修后的尺寸与试用情况需要实际测量值才能判断；当前没有任何复验记录，不预填结果。',role:'质量岗 / 模具管理岗（未分配）',next:'核对复验资料并记录实际结果；结果未出前不恢复生产。'},
  {id:'qualification',label:'资格确认',status:'全部待确认',title:'查看生产资格',detail:'10,924 副模具的资格状态全部是「待确认（pending_qualification）」；即便将来复验合格，资格也要单独办理。',role:'模具管理岗 / 质量岗（未分配）',next:'按复验结果核对适用范围与资格，不能仅凭维修完成恢复生产。'},
];

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function MoldRepair() {
  const [molds,setMolds] = useState(0),[maint,setMaint] = useState(0),[loadErr,setLoadErr] = useState('');
  useEffect(()=>{let alive=true;fetch('/api/tnet/page/mold-trial-summary',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(!alive)return;setMolds(Number(d?.summary?.molds)||0);setMaint(Number(d?.summary?.maintenances)||0);})
    .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
   return()=>{alive=false;};},[]);
  const [selected,setSelected] = useWorkspaceState('mold-repair-selected','repair');
  const [notes,setNotes] = useWorkspaceState('mold-repair-notes',{}),[preview,setPreview] = useWorkspaceState('mold-repair-preview','');
  const current = stages.find(item=>item.id===selected);
  return <main className="mrd2-page">
    <header className="mrd2-header"><div><p>模具工作 / 返修与再评估</p><h1>查看模具返修与资格</h1><span>分别查看维修、复验和生产资格的跟进情况。</span></div><a href="#tooling-journey">返回模具跟进</a></header>
    <div className="mrd2-notice">本页只查看与暂存草稿，正式办理在工作区完成；不改变模具资格。</div>
    <section className="mrd2-summary"><div><span>模具档案</span><strong>{fmtN(molds)} 副</strong><small>状态全部「待确认」（pending_qualification）</small></div><div><span>维修进度</span><strong>{loadErr?'读取失败':`维修记录 ${fmtN(maint)} 条`}</strong><small>{loadErr?'不显示替代内容':'mold_maintenance / 寿命事件 / 试模 / 验收 均 无记录'}</small></div><div><span>生产资格</span><strong>待确认</strong><small>一次资格确认都没办过</small></div></section>
    <div className="mrd2-layout"><section className="mrd2-card"><h2>选择查看环节</h2><p>维修、复验和资格分别查看。</p><div className="mrd2-options" aria-label="返修跟进环节">{stages.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="mrd2-reminder"><strong>返修完成不等于复验合格</strong><p>复验合格与资格恢复要另行确认，维修记录只说明工序已做。</p></div></section>
      <section className="mrd2-card mrd2-detail" aria-live="polite"><div className="mrd2-detail-head"><div><p className="mrd2-kicker">模具返修与资格 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><div className="mrd2-description"><strong>当前情况</strong><p>{current.detail}</p><details className="mrd2-stage-detail"><summary>查看{current.label}核对事项</summary>{current.id==='repair'?<dl><div><dt>维修内容</dt><dd>以实际返修记录为准（当前 0 条）</dd></div><div><dt>维修位置</dt><dd>以实际返修记录为准</dd></div></dl>:current.id==='retest'?<dl><div><dt>尺寸复验</dt><dd>待核对</dd></div><div><dt>试用情况</dt><dd>待复验，不预填结果</dd></div></dl>:<dl><div><dt>复验结论</dt><dd>尚未记录</dd></div><div><dt>生产资格</dt><dd>待确认，未恢复</dd></div></dl>}</details></div><dl className="mrd2-facts"><div><dt>后续岗位</dt><dd>{current.role}</dd></div><div><dt>下一步</dt><dd>{current.next}</dd></div></dl><details className="mrd2-followup" key={current.id}><summary>填写{current.label}跟进说明</summary><label>跟进说明<textarea rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));setPreview('');}} placeholder="填写待核事项" /></label><button type="button" onClick={()=>setPreview(current.id)}>预览跟进说明</button>{preview===current.id&&<div role="status"><strong>{current.label} · 待核对</strong><p>{notes[current.id]?.trim()||'尚未填写说明'}</p><small>本页只查看与暂存草稿，不改变资格。</small></div>}</details><div className="mrd2-note"><strong>资格状态需单独核对</strong><p>本页只查看与暂存草稿，复验结论在对应工作区办理，不代表模具已恢复生产资格。</p></div><div className="mrd2-related"><a href="#mold-trial-demo">查看试模记录 →</a><a href="#mobile-mold-handoff-demo">查看移动交接记录 →</a><a href="#tooling">查看模具工作区 →</a></div><small className="mrd2-hint">相关页面资料独立，不自动关联本次返修。</small><small className="mrd2-hint">进入工作区后请重新选择模具，页面不会自动带入。</small></section></div>
  </main>;
}
