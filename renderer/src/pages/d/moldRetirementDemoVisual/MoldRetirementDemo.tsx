// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './moldRetirementDemo.css';

const stages = [
  {id:'retired',label:'退役记录',status:'已退役',title:'查看模具退役情况',detail:'MJ-2026-044 累计使用 18,600 次，超过参考值 15,000 次并出现工作面磨损，10 月 28 日办理退役；实物在模具库 B-2 待处置区，由张建国保管。',next:'核对模具位置、退役原因及历史记录，再决定是否申请再评估。'},
  {id:'reassessment',label:'再评估',status:'待评估',title:'查看再评估准备',detail:'模具管理与质量岗位拟核对磨损程度与可修复性；开始再评估不等于可以复用。',next:'收集检查与维修资料后，由质量与模具管理岗位评估并记录结论。'},
  {id:'qualification',label:'资格确认',status:'资格未恢复',title:'查看生产资格',detail:'当前尚无复验和资格确认结果，生产资格未恢复；退役记录本身也不等于资格已注销。',next:'复验和适用资格需单独办理；再评估不会直接恢复生产资格。'},
];

export default function MoldRetirementDemo() {
  const [selected,setSelected] = useState('retired');
  const current = stages.find(item=>item.id===selected);
  return <main className="mrt-page">
    <header className="mrt-header"><div><p>模具工作 / 退役与再评估</p><h1>查看模具退役与再评估</h1><span>查看退役记录、再评估与生产资格的跟进状态。</span></div><a href="#tooling-journey">返回模具跟进</a></header>
    <div className="mrt-notice">以下为本页业务资料，不提交评估，也不改变模具资格。</div>
    <section className="mrt-summary"><div><span>模具编号</span><strong>MJ-2026-044</strong><small>挤压模具 · 模具库 B-2 待处置区</small></div><div><span>退役状态</span><strong>已退役</strong><small>10 月 28 日登记 · 原记录保留</small></div><div><span>生产资格</span><strong>未恢复</strong><small>退役记录不注销资格，需单独核对</small></div></section>
    <div className="mrt-layout"><section className="mrt-card"><h2>选择查看环节</h2><p>退役、再评估与资格分别查看。</p><div className="mrt-options" aria-label="模具退役跟进">{stages.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="mrt-reminder"><strong>退役记录不等于资格已注销</strong><p>再评估和复验通过也不会自动恢复生产资格，需另行确认。</p></div></section>
      <section className="mrt-card mrt-detail" aria-live="polite"><div className="mrt-detail-head"><div><p className="mrt-kicker">模具 MJ-2026-044 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><div className="mrt-description"><strong>当前情况</strong><p>{current.detail}</p></div><div className="mrt-note"><strong>退役审批链 · MJR-2026-044</strong><p>① 技术复核（模具管理 张建国）· 已核 → ② 质量复核（质量员 周敏）· 待核 → ③ 模具负责人审批 · 未开始。审批未完成前不认定退役生效，也不注销生产资格。</p></div><div className="mrt-next"><h3>下一步</h3><p>{current.next}</p><a href="#tooling">查看模具工作区 →</a><small>进入工作区后请重新选择模具，页面不会自动带入。</small></div><div className="mrt-note"><strong>原历史保留</strong><p>本页不覆盖退役记录，也不代表资格已恢复或已注销。</p></div></section></div>
  </main>;
}
