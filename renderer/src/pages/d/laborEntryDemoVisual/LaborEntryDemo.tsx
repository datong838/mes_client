// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './laborEntryDemo.css';

export default function LaborEntryDemo() {
  const [hours,setHours] = useState('');
  const [worker,setWorker] = useState('张师傅');
  const [recorder,setRecorder] = useState('李班长');
  const [preview,setPreview] = useState(null);
  const numeric = Number(hours);
  const valid = hours!=='' && Number.isFinite(numeric) && numeric>0 && numeric<=24 && /^\d+(\.\d{1,2})?$/.test(hours);
  return <main className="led-page">
    <header className="led-header"><div><p>生产现场 / 劳动记录</p><h1>登记作业工时</h1><span>分别登记作业人员和代录人员，填写工时后查看预览。</span></div><a href="#production-journey">返回生产跟进</a></header>
    <div className="led-notice">不提交报工或执行真实交班；本页登记不会生成报工记录或计算工资。</div>
    <section className="led-summary"><div><span>生产单</span><strong>SC-2026-026</strong><small>6063 型材 · 挤压工序</small></div><div><span>班组</span><strong>一车间 · 甲班</strong><small>张师傅作业 · 李班长代录</small></div><div><span>记录状态</span><strong>草稿未提交</strong><small>填写后核对</small></div></section>
    <div className="led-layout"><section className="led-card"><h2>填写劳动记录</h2><p>选择作业与代录人员，并填写本次工时。</p><div className="led-fields"><label>作业人员<select value={worker} onChange={event=>{setWorker(event.target.value);setPreview(null);}}><option>张师傅</option><option>王师傅</option></select></label><label>代录人员<select value={recorder} onChange={event=>{setRecorder(event.target.value);setPreview(null);}}><option>李班长</option><option>陈班长</option></select></label><label>本次工时 <span>（小时）</span><input type="number" min="0.01" max="24" step="0.01" inputMode="decimal" value={hours} onChange={event=>{setHours(event.target.value);setPreview(null);}} placeholder="输入本次工时" /></label></div><p className="led-hint">工时须大于 0 且不超过 24 小时，最多两位小数。</p><button className="led-primary" type="button" disabled={!valid} onClick={()=>setPreview({worker,recorder,hours})}>预览劳动记录</button></section>
      <section className="led-card led-preview" aria-live="polite"><div className="led-preview-head"><div><p className="led-kicker">生产单 SC-2026-026 / 甲班</p><h2>劳动记录预览</h2></div><span>未提交</span></div>{preview ? <><dl><div><dt>生产任务</dt><dd>SC-2026-026 · 6063 型材</dd></div><div><dt>工序 / 班组</dt><dd>挤压 · 一车间甲班</dd></div><div><dt>作业人员</dt><dd>{preview.worker}</dd></div><div><dt>代录人员</dt><dd>{preview.recorder}</dd></div><div><dt>本次工时</dt><dd>{preview.hours} 小时</dd></div></dl><div className="led-note"><strong>记录用于核对</strong><p>本页不生成报工记录，也不计算工资。</p></div></> : <div className="led-empty"><strong>填写后查看预览</strong><p>选择人员并输入工时，再点击“预览劳动记录”。</p></div>}<a href="#work-report-demo">查看报工填写 →</a><a className="led-secondary" href="#reporting">查看报工工作区 →</a><small>进入工作区后请重新选择生产单，页面不会自动带入。</small></section></div>
  </main>;
}
