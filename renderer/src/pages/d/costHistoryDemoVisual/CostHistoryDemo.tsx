// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './costHistoryDemo.css';

const periods = [
  {id:'oct',label:'2026 年 10 月',cutoff:'2026-11-05 18:00',version:'成本记录第 2 版',code:'CB-2026-1018',status:'已封存',parts:[['材料','¥ 80,000'],['人工','¥ 15,000'],['能源','¥ 5,000']],total:'¥ 100,000',owner:'成本主管 · 韩斌'},
  {id:'sep',label:'2026 年 9 月',cutoff:'2026-10-06 18:00',version:'成本记录第 1 版',code:'CB-2026-0917',status:'已封存',parts:[['材料','¥ 72,000'],['人工','¥ 14,000'],['能源','¥ 4,000']],total:'¥ 90,000',owner:'成本主管 · 韩斌'},
];

export default function CostHistoryDemo() {
  const [selected,setSelected] = useState('oct');
  const [view,setView] = useState('composition');
  const current = periods.find(item=>item.id===selected);
  return <main className="chd-page">
    <header className="chd-header"><div><p>财务成本 / 历史期间</p><h1>查看历史期间成本</h1><span>选择期间，查看来源截止、版本和成本组成。</span></div><a href="#cost-comparison">返回成本对比</a></header>
    <div className="chd-notice">本页只读已封存期间记录：查看不会修改封存资料、不会发布成本，也不重算历史金额。</div>
    <section className="chd-summary"><div><span>查看范围</span><strong>2 个历史期间</strong><small>按期间查看来源截止与版本</small></div><div><span>记录数量</span><strong>2 个期间</strong><small>可分别查看来源与版本</small></div><div><span>当前草算</span><strong>另行查看</strong><small>不与历史记录混合</small></div></section>
    <div className="chd-layout"><section className="chd-card"><h2>选择历史期间</h2><p>每个期间显示对应的成本记录。</p><div className="chd-options" aria-label="历史成本期间">{periods.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label} · {item.code}</span><small>{item.version} · {item.total}</small><small>{item.cutoff} · 责任岗 {item.owner}</small></button>)}</div><div className="chd-current"><strong>当前期间草算</strong><p>当前草算需在成本工作区另行查看，不覆盖历史记录。</p><a href="#costing">查看成本工作区 →</a></div></section>
      <section className="chd-card chd-detail" aria-live="polite"><div className="chd-detail-head"><div><p className="chd-kicker">历史期间 / {current.label}</p><h2>{current.label}成本</h2></div><span>{current.status}</span></div><dl className="chd-meta"><div><dt>封存记录编号</dt><dd>{current.code}</dd></div><div><dt>来源截止</dt><dd>{current.cutoff}</dd></div><div><dt>记录版本</dt><dd>{current.version}</dd></div><div><dt>所属期间</dt><dd>{current.label}</dd></div><div><dt>责任岗</dt><dd>{current.owner}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div></dl><nav className="chd-view-tabs" aria-label="历史成本查看方式">{[['composition','成本组成'],['sources','来源与截止'],['compare','期间对照']].map(([id,label])=><button key={id} type="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</nav><div aria-live="polite">{view==='composition'?<><h3>成本组成 · 人民币</h3><dl className="chd-parts">{current.parts.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}<div className="chd-total"><dt>对照合计</dt><dd>{current.total}</dd></div></dl></>:view==='compare'?<div className="chd-period-compare"><strong>历史期间对照 · 人民币</strong><p>2026 年 10 月：¥ 100,000</p><p>2026 年 9 月：¥ 90,000</p><p>10 月较 9 月增加 ¥ 10,000</p><small>独立对照，用于评审；各期间来源截止时间不同，需另行核对。</small></div>:<div className="chd-source-detail"><strong>{current.label}来源</strong><p>材料、人工及能源资料按各自来源截止时间汇总；具体原始记录需在各工作区另行核对。</p><dl><div><dt>封存记录编号</dt><dd>{current.code}</dd></div><div><dt>来源截止</dt><dd>{current.cutoff}</dd></div><div><dt>记录版本</dt><dd>{current.version}</dd></div><div><dt>责任岗</dt><dd>{current.owner}</dd></div><div><dt>当前草算</dt><dd>在成本工作区独立查看，不覆盖本历史记录。</dd></div></dl></div>}</div><div className="chd-note"><strong>历史记录独立查看</strong><p>显示内容为封存期间的原记录与金额，不代表新发布或当前草算结果。</p></div><small className="chd-hint">进入其他工作区后需重新选择期间，页面不会自动带入。</small></section></div>
  </main>;
}
