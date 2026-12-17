// @ts-nocheck — 视觉稿移植（九十五节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';
import './planningJourney.css';

// 生产需求与排程跟进（齐套 → 排程 → 派工 → 余量）
// 数据来源：GET /api/tnet/page/planningJourney → rows[]
//   rows[] = 生产需求（GY-xx）：productName / quantity(kg) / finishWeightKg(已完成 kg) / progress
//            / demandOrders(关联订单数) / activeDays / scheduleStatus
// 口径：余量 = quantity − finishWeightKg（能算就算，不让人去别的页面抄）；
//       物料准备（铝棒齐套）老库没有按需求登记的齐套量，显示 — 不估算。
// 设计版原来的计划单号与物料/数量均为示意，已换成真实需求行。
const API = '/api/tnet/page/planningJourney';

const kg = v => (v === null || v === undefined ? null : Number((Number(v) / 1000).toFixed(2)));

export default function PlanningJourney({onOpen, onBack}) {
  const [selected, setSelected] = useWorkspaceState('planning-journey-selected', 'material');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?pageSize=50`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { if (alive) setRows(d.rows || []); })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const top = rows[0] || null;
  const topName = top ? `${top.productName || '—'}（${top.demandNo}）` : '—';
  const topQty = top ? `${kg(top.quantity)} 吨` : '—';
  // 余量 = 需求量 − 已完成量；两者都得有数才算，缺一个就 —
  const remain = top && top.quantity !== null && top.quantity !== undefined
    && top.finishWeightKg !== null && top.finishWeightKg !== undefined
    ? Number((Number(top.quantity) - Number(top.finishWeightKg)).toFixed(2)) : null;
  const progressPct = top && top.progress !== null && top.progress !== undefined
    ? (Number(top.progress) * 100).toFixed(1) : null;

  const steps = [
    {id: 'material', number: '01', name: '物料准备', owner: '计划员', state: '待核对', title: '查看生产需求与物料准备',
      detail: `当前最大生产需求：${topName}，计划 ${topQty}，关联 ${top?.demandOrders ?? '—'} 张订单。物料齐套量现有数据按材料码登记、未挂到需求上，需进工作区按料核对。`,
      facts: [['生产需求', topName], ['材料需求', '铝棒齐套量无需求级登记'], ['责任岗位', '计划员']],
      href: '#production-sources', action: '进入生产来源'},
    {id: 'schedule', number: '02', name: '排程安排', owner: '排程员', state: '待查看', title: '查看生产单与排程安排',
      detail: `需求 ${top?.demandNo ?? '—'} 已完成 ${kg(top?.finishWeightKg) ?? '—'} 吨，进度 ${progressPct ?? '—'}%，活跃 ${top?.activeDays ?? '—'} 天。`,
      facts: [['生产需求', top?.demandNo ?? '—'], ['计划数量', topQty], ['进度', progressPct === null ? '—' : `${progressPct}%`]],
      href: '#production-plan-intake', action: '进入排程接收'},
    {id: 'dispatch', number: '03', name: '派工准备', owner: '计划员', state: '待核对', title: '查看派工与资源材料安排',
      detail: '派工按生产单下达；本页只做核对入口，不生成生产单、不下达派工。',
      facts: [['生产需求', top?.demandNo ?? '—'], ['工序', '按路线版本展开'], ['责任岗位', '计划员']],
      href: '#dispatch-commitments', action: '进入派工工作区'},
    {id: 'remainder', number: '04', name: '余量跟进', owner: '计划员', state: '待查看', title: '查看生产单剩余数量',
      detail: `余量 = 计划量 − 已完成量 = ${kg(top?.quantity) ?? '—'} − ${kg(top?.finishWeightKg) ?? '—'} = ${remain === null ? '—' : kg(remain)} 吨。`,
      facts: [['生产需求', top?.demandNo ?? '—'], ['剩余数量', remain === null ? '—' : `${kg(remain)} 吨`], ['责任岗位', '计划员']],
      href: '#production-remainder', action: '进入余量工作区'},
  ];

  const current = steps.find(step => step.id === selected) || steps[0];

  return <main className="oj">
    <header className="oj-header">
      <div>
        <p>计划工作 / 齐套与排程</p>
        <h1>生产需求与排程跟进</h1>
        <span>{loading ? '正在读取生产需求…' : `共 ${rows.length} 条生产需求 · 合计 ${rows.reduce((s, r) => s + Number(r.demandOrders || 0), 0)} 张关联订单`}</span>
      </div>
      <button type="button" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>
    <p className="oj-demo-note">办理边界，查看不会生成生产单或下达派工。</p>
    <section className="oj-order" aria-label="生产需求概况">
      <div><span>生产需求</span><strong>{loading ? '…' : (top?.productName || '—')}</strong><small>{top ? `需求 ${top.demandNo}` : '—'}</small></div>
      <div><span>计划数量</span><strong>{loading ? '…' : topQty}</strong><small>按需求汇总（kg→吨）</small></div>
      <div><span>已完成 / 余量</span><strong>{loading ? '…' : `${kg(top?.finishWeightKg) ?? '—'} / ${remain === null ? '—' : kg(remain)}`}</strong><small>吨 · 余量=计划−已完成</small></div>
      <div><span>当前查看</span><strong>{current.name}</strong><small>{current.owner} · {current.state}</small></div>
    </section>
    <section className="oj-journey">
      <header><div><h2>齐套与排程跟进</h2><p>选择环节查看工作内容。</p></div><span>物料 → 排程 → 派工 → 余量</span></header>
      <nav aria-label="计划跟进环节">{steps.map(step => <button type="button" key={step.id} aria-pressed={current.id === step.id} onClick={() => setSelected(step.id)}><b>{step.number}</b><span><strong>{step.name}</strong><small>{step.owner}</small></span><em>{step.state}</em></button>)}</nav>
    </section>
    <section className="oj-detail" aria-live="polite">
      <div>
        <p className="oj-kicker">{current.name} · {current.owner}</p>
        <h2>{current.title}</h2>
        <p>{err ? `读取失败：${err}` : current.detail}</p>
        <dl>{current.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <small>进入各工作区后，请重新选择并核对对应生产单或需求。</small>
      </div>
      <a href={current.href} onClick={() => onOpen?.(current.href.slice(1))}>{current.action} <span aria-hidden="true">→</span></a>
    </section>
    <aside className="oj-next">
      <div><strong>齐套、方案与派工跟进</strong><p>查看材料准备、候选排程方案及现场交接；各画面按生产单分别核对。</p></div>
      <div className="oj-next-links planning-related">
        <details><summary>需求与准备</summary><div><a href="#production-allocation-demo">预览需求数量分配 →</a><a href="#production-shortage-review-demo">查看齐套缺口 →</a><a href="#planning-readiness-demo">查看齐套准备 →</a></div></details>
        <details><summary>排程与资源</summary><div><a href="#schedule-candidate-compare-demo">对照排程候选 →</a><a href="#planning-comparison">比较排程方案 →</a><a href="#resource-load-demo">查看设备负荷 →</a><a href="#schedule-review-demo">查看候选审阅 →</a><a href="#scheduling-conflict-demo">查看排程冲突 →</a></div></details>
        <details><summary>派工与余量</summary><div><a href="#production-remainder-demo">查看余量调整 →</a><a href="#dispatch-read-demo">查看派工交接 →</a></div></details>
      </div>
    </aside>
  </main>;
}
