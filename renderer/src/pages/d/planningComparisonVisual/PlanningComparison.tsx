// @ts-nocheck — 视觉稿移植（九十六节）
// 排程方案比较：与排程台的「情景对比（交期 vs 换型）」读同一份数据。
// 以前这页写死 SC-2026-026 / EX-01 / 11-15，跟排程台今天的排程对不上；现在两边同源。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {scheduleScenarios} from '../planningScheduling/scheduleScenarios';
import MiniGantt from '../planningScheduling/MiniGantt.jsx';
import {loadScheduleDrafts, saveScheduleDrafts, makeDraftId} from '../../../components/visualShared/scheduleStore';
import {readLogin, staffLabel} from '../../../lib/loginSession';
import '../orderChangePreviewVisual/orderChangePreview.css';
import '../planningScheduling/scheduleBoard.css';
import './planningComparison.css';

const scenario = scheduleScenarios.find(item => item.id === 'P3');
const result = scenario ? scenario.result : null;

const formatAt = iso => {
  const date = new Date(iso || Date.now());
  if (Number.isNaN(date.getTime())) return '—';
  const pad = value => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export default function PlanningComparison({onOpen}) {
  const [choice, setChoice] = useWorkspaceState('planning-comparison-choice', 'A');
  const [drafts, setDrafts] = useState([]);
  const [adoption, setAdoption] = useState(null);
  const [draftId, setDraftId] = useState('');

  useEffect(() => {
    let alive = true;
    loadScheduleDrafts().then(payload => { if (alive) setDrafts(payload.list || []); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!result) return <main className="oc-preview"><header><div><h1>比较生产排程方案</h1></div></header><p role="status">当前没有排产对比记录：现有数据里没有可对比的排程方案。</p></main>;

  const sides = [
    {key: 'A', alt: result.alternatives[0], chart: result.chart.before, label: result.chart.beforeLabel, hint: result.chart.beforeHint},
    {key: 'B', alt: result.alternatives[1], chart: result.chart.after, label: result.chart.afterLabel, hint: result.chart.afterHint},
  ];
  const picked = sides.find(item => item.key === choice) || sides[0];

  // 采纳只是写排程草案：不下派工、不改正式工单，跟排程台一条边界。
  const adopt = () => {
    const id = makeDraftId(drafts);
    const record = {
      id,
      at: new Date().toISOString(),
      templateId: 'P3',
      title: `情景对比（交期 vs 换型）· 方案 ${picked.key}`,
      headline: `${result.headline} 本次采纳：方案 ${picked.key} · ${picked.alt.name}`,
      owner: result.owner,
      status: 'draft',
    };
    const next = [...drafts, record];
    setDrafts(next);
    saveScheduleDrafts(next);
    setDraftId(id);
    // 采纳人取登录人，不能写死（换人登录后仍显示张工就是信息不自洽）。
    setAdoption({by: staffLabel(readLogin()?.person) || '计划员', time: '刚刚'});
  };
  const undo = () => { setAdoption(null); setDraftId(''); };

  return <main className="oc-preview pc-page">

    <header>
      <div>
        <p>生产计划 / 排程方案</p>
        <h1>比较生产排程方案</h1>
        <span>本次对比：1# 挤压线 4 个订单。下图是<b>当天开工顺序</b>（白班 08:00–中班 24:00，无夜班）；整批完工 A 在 11-27、B 在 11-28，两套差别只在换模与加班。</span>
      </div>
      <a href="#planning" onClick={() => onOpen?.('planning')}>返回排程台</a>
    </header>

    <section className="pc-summary" aria-label="对比结论">
      <p><strong>结论：</strong>{result.headline}</p>
      <p className="pc-summary-meta">这一版的口径：{result.intent.label} · {result.based}</p>
    </section>

    <section className="pc-choices" aria-label="候选排程方案">
      {sides.map(side => <button type="button" key={side.key} className={`pc-choice${choice === side.key ? ' is-on' : ''}`} aria-pressed={choice === side.key} onClick={() => setChoice(side.key)}>
        <span className="pc-choice-head">
          <strong>{side.label}</strong>
          <em>{side.alt.tag}</em>
          {choice === side.key && <b>当前选中</b>}
        </span>
        <span className="pc-choice-hint">{side.hint}</span>
        <ul>{side.alt.points.map(point => <li key={point}>{point}</li>)}</ul>
        <span className="pc-choice-cost">代价：{side.alt.cost}</span>
        <span className="pc-choice-best">适用：{side.alt.best}</span>
      </button>)}
    </section>

    <section className="pc-charts" aria-label="两套方案的设备占用">
      <div className="sb-chart">
        {sides.map(side => <div className="sb-chart-block" key={side.key}>
          <p className="sb-chart-title"><strong>{side.label}</strong><span>{side.hint}</span></p>
          <MiniGantt resources={result.chart.resources} data={side.chart}/>
        </div>)}
        {result.chart.caption && <p className="sb-chart-caption">{result.chart.caption}</p>}
        <p className="sb-chart-legend"><span className="sb-dot is-planned">未改动</span><span className="sb-dot is-changed">与另一套不同</span></p>
      </div>
    </section>

    <section className="pc-metrics" aria-label="关键指标">
      {result.metrics.map(item => <div key={item.label} className={item.tone === 'warn' ? 'is-warn' : 'is-ok'}>
        <span>{item.label}</span>
        <strong>{item.value}</strong>
      </div>)}
    </section>

    <section className="oc-card pc-detail">
      <h2>差在哪</h2>
      <div className="sb-table-scroll">
        <table>
          <thead><tr>{result.detail.columns.map((name, index) => <th key={name + index}>{name}</th>)}</tr></thead>
          <tbody>{result.detail.rows.map((row, index) => <tr key={`${row[0]}-${index}`}>
            {result.detail.columns.map((_, cellIndex) => <td key={cellIndex}>{row[cellIndex] ?? '—'}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="sb-impact"><strong>影响面：</strong>{result.impact}</p>
      <p className="sb-owner"><strong>责任岗：</strong>{result.owner}</p>
    </section>

    <section className="oc-card pc-actions" aria-live="polite">
      {!adoption ? <>
        <p>选「{picked.label}」后可以采纳为排程草案；采纳只是写草案，不下派工、不改正式工单。</p>
        <button type="button" className="pc-adopt" onClick={adopt}>采纳方案 {picked.key} 为草案</button>
      </> : <>
        <strong>已采纳 · 方案 {picked.key} · {adoption.by} · {adoption.time}</strong>
        <p>已写入排程草案 {draftId}，没有下派工、没有改动正式工单。派工仍到「派工交接」办理。</p>
        <button type="button" className="pc-undo" onClick={undo}>撤销采纳</button>
      </>}
      {drafts.length > 0 && <p className="pc-drafts">本机最近一条草案：{drafts[drafts.length - 1].id} · {formatAt(drafts[drafts.length - 1].at)}</p>}
    </section>

    <p className="pc-foot">两套方案读的都是排程台的同一份数据；换个场景请回 <a href="#planning" onClick={() => onOpen?.('planning')}>排程台</a> 选模板。</p>
  </main>;
}
