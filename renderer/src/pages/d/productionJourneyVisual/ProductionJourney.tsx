// @ts-nocheck — 视觉稿移植（九十五节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useProductionProgress} from '../../../components/visualShared/productionProgress';
import '../orderJourneyVisual/orderJourney.css';
import './productionAssist.css';

// 生产任务跟进（生产来源 → 计划排程 → 现场任务 → 生产报工）
// 数据来源：GET /api/tnet/page/productionJourney → items[]（品类 × 工序 的完成进度）
//   code / name / processCode / plannedQty(计划量) / completedQty(报工重量 kg) / progress(0-100)
//   / outputPcs(支数) / status(done|in_progress)
// 流程条仍按本会话实际走到的节点算（useProductionProgress，与下方 AI 核对同源，避免同页打架）；
// 卡片与环节事实里的数字用真实报工进度，不再写死「6063 型材 100 支 / 已报 60 支 / 张师傅」。
const API = '/api/tnet/page/productionJourney';

const ton = v => (v === null || v === undefined ? '—' : `${Number((Number(v) / 1000).toFixed(2))} 吨`);

export default function ProductionJourney({onOpen, onBack}) {
  // 流程条不再写死「已准备/已安排/作业中/待核对」：按本会话实际走到的节点算，
  // 与页面下方 AI 核对同源，避免「上面说作业中、下面说已完工」。
  const progress = useProductionProgress();
  const steps = progress.steps;
  // 默认落在当前卡点那一步：打开就是「现在要办的那一环」，而不是永远第一步
  const [selected, setSelected] = useWorkspaceState('production-journey-selected', () => {
    const hit = progress.stuck ? steps.find(step => step.name === progress.stuck.name) : null;
    return hit ? hit.id : 'report';
  });
  const [question, setQuestion] = React.useState(''), [answer, setAnswer] = React.useState('');
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({done: 0, running: 0, plannedQty: 0, completedQty: 0});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    // 取 1 条只为拿「当前最大进度」那张；卡片合计用后端全量 stats——643 个品类×工序
    // 只拉 200 条去加，计划量/报工重量都会少报 2/3。
    fetch(`${API}?pageSize=1`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        if (!alive) return;
        setItems(d.items || []); setTotal(d.total || 0);
        setStats(d.stats || {done: 0, running: 0, plannedQty: 0, completedQty: 0});
      })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const doneCount = Number(stats.done || 0);
  const runningCount = Number(stats.running || 0);
  const sumPlanned = Number(stats.plannedQty || 0);
  const sumDone = Number(stats.completedQty || 0);
  const top = items[0] || null;

  // 环节事实里补真实进度（不改设计结构，只把「100 支 / 60 支」这类示意数字换成真数）
  const stepsWithFacts = steps.map(step => {
    if (step.id === 'floor') return {...step, facts: [[...step.facts[0]], ['进行中工序', `${runningCount} 个（全库）`]]};
    if (step.id === 'report') return {...step, facts: [[...step.facts[0]], ['已完工工序', `${doneCount} 个`], ['报工重量', ton(sumDone)]]};
    if (step.id === 'plan') return {...step, facts: [[...step.facts[0]], ['计划量合计', ton(sumPlanned)]]};
    return step;
  });
  const current = stepsWithFacts.find(step => step.id === selected) || stepsWithFacts[0];

  return <main className="oj">
    <header className="oj-header">
      <div>
        <p>生产工作台 / 生产任务跟进</p>
        <h1>生产任务跟进</h1>
        <span>查看生产单 {progress.order} 从需求、计划到现场和报工的进度 · {progress.note}</span>
      </div>
      <button type="button" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>
    <p className="oj-demo-note">本页只查看与暂存草稿，正式办理在工作区完成；单据与进度不代表线上记录。</p>

    <section className="oj-order" aria-label="跟进概况">
      <div><span>跟进事项</span><strong>{progress.order}</strong><small>{top ? `当前最大进度：${top.name}` : '—'}</small></div>
      <div><span>计划量合计</span><strong>{loading ? '…' : ton(sumPlanned)}</strong><small>共 {total} 个品类×工序（全库）</small></div>
      <div><span>现场执行</span><strong>{loading ? '…' : `${runningCount} 个在制`}</strong><small>status=in_progress</small></div>
      <div><span>报工重量</span><strong>{loading ? '…' : ton(sumDone)}</strong><small>已完工 {doneCount} 个工序</small></div>
    </section>

    <section className="oj-journey">
      <header><div><h2>生产工作环节</h2><p>选择环节查看工作内容。</p></div><span>需求 → 排程 → 现场 → 报工</span></header>
      <nav aria-label="生产工作环节">{stepsWithFacts.map(step => <button type="button" key={step.id} aria-pressed={current.id === step.id}
        onClick={() => setSelected(step.id)}>
        <b>{step.number}</b><span><strong>{step.name}</strong><small>{step.owner}</small></span><em>{step.state}</em>
      </button>)}</nav>
    </section>

    <section id="productionJourney-detail" className="oj-detail" aria-live="polite">
      <div>
        <p className="oj-kicker">{current.name} · {current.owner}</p>
        <h2>{current.title}</h2>
        <p>{err ? `读取失败：${err}` : current.detail}</p>
        <dl>
          <div><dt>生产单</dt><dd>{progress.order}{top ? ` · ${top.name}` : ''}</dd></div>
          {current.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <small>进入对应工作区后请重新选择生产单或任务；本页只作进度跟进，不代替工作区记录。</small>
      </div>
      <a href={current.href} onClick={() => onOpen?.(current.href.slice(1))}>{current.action} <span aria-hidden="true">→</span></a>
    </section>

    <aside className="oj-next">
      <div><strong>生产协作</strong><p>与计划员、班组长或 MES 助理一起跟进生产。</p></div>
      <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('mes-chat-open', {detail: 'production'}))}>打开生产协作群</button>
    </aside>
    <aside className="oj-next">
      <div><strong>现场报工与班组交接</strong><p>查看当前生产单的报工草稿、更正和交班事项。</p></div>
      <div className="oj-next-links production-related">
        <details><summary>开工与用料</summary><div><a href="#task-preparation-demo">查看开工前准备 →</a><a href="#shop-material-pick-draft-demo">查看现场领料核对 →</a><a href="#shop-material-use-demo">查看材料来源 →</a></div></details>
        <details><summary>任务与报工</summary><div><a href="#shift-task-progress-demo">查看班组任务进度 →</a><a href="#work-report-demo">查看报工草稿 →</a><a href="#labor-entry-demo">查看劳动记录 →</a><a href="#report-amend-demo">查看报工更正 →</a></div></details>
        <details><summary>交班与异常</summary><div><a href="#shift-handoff-demo">查看班组交接 →</a><a href="#shop-observation-demo">查看现场异常 →</a></div></details>
      </div>
    </aside>
  </main>;
}
