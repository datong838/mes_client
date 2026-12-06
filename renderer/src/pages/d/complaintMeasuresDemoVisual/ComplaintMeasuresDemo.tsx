// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './complaintMeasuresDemo.css';

const measures = [
  {id:'packaging',title:'改善包装防护',owner:'仓储班组 周敏',due:'11 月 28 日',action:'针对客户问题 TS-2026-018 到货表面擦伤，型材端部增加护角，并更新包装作业说明。',execution:'试做包装已完成',executionDetail:'仓储班组按新方式完成一批试做包装；执行记录留存，不据此判定措施效果。',verification:'待验证',verificationDetail:'质量人员待核对后续发货批次的包装与到货反馈，效果结论待独立验证。'},
  {id:'inspection',title:'增加发货前检查',owner:'质量检验 李岚',due:'11 月 29 日',action:'发货前逐件核对外观和包装完整情况，按检查表记录原值。',execution:'执行中',executionDetail:'检查表已准备，后续批次按表核对；执行进展不代表客户问题已关闭。',verification:'待验证',verificationDetail:'待收集检查记录与客户反馈，由质量岗位独立验证措施效果，不自动沿用执行结果。'},
];

export default function ComplaintMeasuresDemo() {
  const [selected,setSelected] = useState('packaging');
  const [view,setView] = useState('execution');
  const current = measures.find(item=>item.id===selected);
  return <main className="cmd-page">
    <header className="cmd-header"><div><p>质量工作 / 客户问题跟进</p><h1>查看客户问题与改进措施</h1><span>选择措施，查看执行情况和后续效果验证。</span></div><a href="#quality-journey">返回质量跟进</a></header>
    <div className="cmd-notice">办理边界，不提交检验判定或客诉结果；查看不会向客户发送回复或关闭问题。</div>
    <section className="cmd-fact"><div><span>客户问题</span><strong>TS-2026-018 · 到货表面擦伤</strong><small>华辰制造 / 6063 型材</small></div><div><span>已知情况</span><strong>客户反馈部分型材表面擦伤</strong><small>涉及数量与原因仍需结合实际资料核对</small></div><div><span>跟进状态</span><strong>措施跟进中</strong><small>效果待独立验证，问题未关闭</small></div></section>
    <div className="cmd-layout"><section className="cmd-card"><h2>改进措施</h2><p>选择一项查看执行和验证情况。</p><div className="cmd-options" aria-label="改进措施">{measures.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.title}</span><small>{item.owner} · 计划 {item.due}</small><small>执行：{item.execution} · 效果：{item.verification}</small></button>)}</div></section>
      <section className="cmd-card cmd-detail" aria-live="polite"><div className="cmd-detail-head"><div><p className="cmd-kicker">客户问题 TS-2026-018 / 改进措施</p><h2>{current.title}</h2></div><span className="cmd-status">{current.verification}</span></div><dl className="cmd-facts"><div><dt>措施内容</dt><dd>{current.action}</dd></div><div><dt>负责班组 / 岗位</dt><dd>{current.owner}</dd></div><div><dt>计划完成</dt><dd>{current.due}</dd></div></dl><nav className="cmd-view-tabs" aria-label="措施跟进视角">{[['execution','措施进展'],['verification','效果验证']].map(([id,label])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</nav><div className="cmd-progress" aria-live="polite">{view==='execution'?<section><span>执行情况</span><strong>{current.execution}</strong><p>{current.executionDetail}</p></section>:<section><span>效果验证</span><strong>{current.verification}</strong><p>{current.verificationDetail}</p></section>}</div><div className="cmd-note"><strong>措施执行不等于效果验证</strong><p>效果未验证，客户问题尚不能视为关闭；核对后续批次和客户反馈。</p></div><a className="cmd-link" href="#mobile-improvement-progress-demo">查看移动措施进展 →</a><a className="cmd-link" href="#improvement-verify-demo">查看效果验证 →</a><a className="cmd-link" href="#quality-case">查看客户问题工作区 →</a><small className="cmd-hint">进入工作区后请重新选择客户问题；页面不会自动带入。</small></section></div>
  </main>;
}
