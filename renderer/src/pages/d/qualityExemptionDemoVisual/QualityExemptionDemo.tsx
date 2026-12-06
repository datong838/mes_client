// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './qualityExemptionDemo.css';

const examples = [
  {id:'film',record:'MJ-2026-018',supplier:'德信包装',material:'包装膜 A',batch:'SH-2026-018',quantity:'100 卷',period:'2026-11-01 至 2026-11-30',scope:'范围内待核',note:'免检范围限于单号 MJ-2026-018 所列批次 SH-2026-018、物料包装膜 A、数量 100 卷及有效期内；由质量负责人陈工在桌面审阅核对适用性，其他批次另行核对。',restriction:'超过所列数量或有效期的部分不按本范围处理；免检不等于物料可用或已放行，使用前仍须查看质量状态。'},
  {id:'bar',record:'MJ-2026-016',supplier:'华源材料',material:'6063 铝棒',batch:'SH-2026-016',quantity:'500 千克',period:'2026-11-01 至 2026-11-20',scope:'有效期已过 · 待重核',note:'所列有效期至 2026-11-20，当前批次是否适用需质量负责人陈工重新核对；过期不自动延续免检。',restriction:'超出有效期的批次不能依据本单推定免检；须重新核对适用性并由质量岗位确认，免检与放行分别办理。'},
];

export default function QualityExemptionDemo() {
  const [selected,setSelected] = useState('film');
  const current = examples.find(item=>item.id===selected);
  return <main className="qed-page">
    <header className="qed-header"><div><p>质量工作 / 免检范围</p><h1>查看免检范围</h1><span>按免检单核对物料、批次、数量和有效期，并核对适用性。</span></div><a href="#quality-journey">返回质量跟进</a></header>
    <div className="qed-notice">以下为本页业务资料，不提交检验判定或客诉结果；免检与放行分别核对，免检不代表物料可用或已放行。</div>
    <div className="qed-layout"><section className="qed-card"><h2>选择免检单</h2><p>分别查看适用范围和不适用提示。</p><div className="qed-options" aria-label="免检单列表">{examples.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.material}</span><small>{item.record} · {item.batch}</small><small>数量 {item.quantity} · {item.scope}</small><small>有效期 {item.period}</small></button>)}</div><div className="qed-reminder"><strong>免检与放行分别核对</strong><p>实际使用前仍需查看质量状态和适用条件。</p></div></section>
      <section className="qed-card qed-detail" aria-live="polite"><div className="qed-detail-head"><div><p className="qed-kicker">免检范围 / 待质量岗位核对</p><h2>{current.material}</h2></div><span>{current.scope}</span></div><dl className="qed-facts"><div><dt>免检单号</dt><dd>{current.record}</dd></div><div><dt>供应商</dt><dd>{current.supplier}</dd></div><div><dt>适用物料</dt><dd>{current.material}</dd></div><div><dt>适用批次</dt><dd>{current.batch}</dd></div><div><dt>适用数量</dt><dd>{current.quantity}</dd></div><div><dt>有效期</dt><dd>{current.period}</dd></div></dl><div className="qed-description"><strong>范围说明</strong><p>{current.note}</p></div><div className="qed-warning"><strong>不适用提示</strong><p>{current.restriction}</p></div><a className="qed-link" href="#quality-scope">查看免检与件质量工作区 →</a><small className="qed-hint">进入工作区后请重新选择资料，页面不会自动带入。</small></section></div>
  </main>;
}
