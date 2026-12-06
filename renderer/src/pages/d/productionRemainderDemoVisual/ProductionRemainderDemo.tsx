// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './productionRemainderDemo.css';

export default function ProductionRemainderDemo() {
  const [quantity,setQuantity] = useWorkspaceState('production-remainder-quantity','');
  const [preview,setPreview] = useWorkspaceState('production-remainder-preview',null);
  const [plannedDate,setPlannedDate] = useWorkspaceState('production-remainder-date','');
  const [note,setNote] = useWorkspaceState('production-remainder-note','');
  const valid = quantity !== '' && Number.isInteger(Number(quantity)) && Number(quantity)>=0 && Number(quantity)<=40;
  return <main className="prd2-page">
    <header className="prd2-header"><div><p>计划与排程 / 生产余量</p><h1>查看生产单余量</h1><span>核对已完成数量，并预览待安排数量的调整草稿。</span></div><a href="#planning-journey">返回计划跟进</a></header>
    <div className="prd2-notice">查看不会生成生产单或下达派工。</div>
    <section className="prd2-summary"><div><span>生产单</span><strong>SC-2026-026</strong><small>6063 型材 · 挤压工序</small></div><div><span>计划数量</span><strong>100 支</strong><small>原计划</small></div><div><span>已完成</span><strong>60 支</strong><small>历史记录保留</small></div><div><span>待安排</span><strong>40 支</strong><small>原待安排数量</small></div></section>
    <div className="prd2-layout"><section className="prd2-card"><h2>填写拟调整数量</h2><p>输入拟继续安排的数量，查看调整草稿。</p><label className="prd2-field">拟安排数量 <span>（支）</span><input type="number" min="0" max="40" step="1" inputMode="numeric" value={quantity} onChange={event=>{setQuantity(event.target.value);setPreview(null);}} placeholder="输入 0 至 40" /></label><p className="prd2-hint">待安排 40 支；请输入 0 至 40 的整数。</p><label className="prd2-field">拟安排日期<input type="date" value={plannedDate} onChange={event=>{setPlannedDate(event.target.value);setPreview(null);}} /></label><label className="prd2-field">安排说明<input value={note} onChange={event=>{setNote(event.target.value);setPreview(null);}} placeholder="例如：待核对设备时间" /></label><button className="prd2-primary" type="button" disabled={!valid} onClick={()=>setPreview(Number(quantity))}>预览调整草稿</button><div className="prd2-history"><strong>已完成历史保持不变</strong><p>已完成 60 支用于核对，本次草稿不修改历史记录。</p></div></section>
      <section className="prd2-card prd2-preview" aria-live="polite"><div className="prd2-preview-head"><div><p className="prd2-kicker">生产单 SC-2026-026</p><h2>余量调整预览</h2></div><span>调整草稿 · 未发布</span></div>{preview!==null ? <><dl><div><dt>已完成</dt><dd>60 支</dd></div><div><dt>原待安排</dt><dd>40 支</dd></div><div><dt>拟继续安排</dt><dd>{preview} 支</dd></div><div><dt>尚未安排</dt><dd>{40-preview} 支</dd></div><div><dt>拟安排日期</dt><dd>{plannedDate||'未填写'}</dd></div><div><dt>安排说明</dt><dd>{note.trim()||'未填写'}</dd></div></dl><div className="prd2-note"><strong>仅为数量预览</strong><p>拟安排数量尚未发布，未安排余量需由计划员重新核对；本预览不重排、不关闭生产任务，人工与资源池保留。</p></div></> : <div className="prd2-empty"><strong>填写后查看预览</strong><p>输入拟安排数量，再点击“预览调整草稿”。</p></div>}<a href="#planning">查看计划工作区 →</a><small>进入工作区后请重新选择生产单；页面不会自动带入。</small></section></div>
  </main>;
}
