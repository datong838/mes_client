// @ts-nocheck — 视觉稿移植（九十五节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';

// 生产记录差异跟进（发现差异 → 原报工 → 质量核对 → 后续处理）
// 数据来源：GET /api/tnet/page/correction-journey → items[]（生产单报工差异，实测 4,778 条）
//   productionOrderNo / productName / plannedQty / actualQty / diffQty / diffReason / status / updatedAt
// 差异 = 计划量 − 实报量；老库没有差异原因字段（diffReason 固定"待跟进核实"），不编原因。
// 设计版原来的生产单号与两个数量为示意，已换成真实差异记录。
const API = '/api/tnet/page/correction-journey';

const num = v => (v === null || v === undefined ? '—' : Number(v).toLocaleString('zh-CN'));

export default function CorrectionJourney({onOpen, onBack}) {
  const [selected, setSelected] = useWorkspaceState('correction-journey-selected', 'difference');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    // 取 1 条：本页只展示「最严重/最近一张差异」与全库总数，不需要 200 条样本。
    // 2026-12-10 前拉 200 条后写「已加载 200 单」，4,778 单里 200 条是样本，容易被当成全量。
    fetch(`${API}?pageSize=1`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { if (alive) { setItems(d.items || []); setTotal(d.total || 0); } })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const top = items[0] || null;
  const steps = [
    {id: 'difference', number: '01', name: '发现差异', owner: '现场班组', state: loading ? '读取中' : `${total} 单`, title: '查看报工数量差异',
      detail: '对照计划量与实报量，差异 = 计划 − 实报；现有数据没有差异原因，需现场核实。',
      facts: [['生产单', top?.productionOrderNo ?? '—'], ['差异', top ? `${num(top.diffQty)}（计划 ${num(top.plannedQty)} / 实报 ${num(top.actualQty)}）` : '—']],
      href: '#reporting', action: '查看报工工作区'},
    {id: 'original', number: '02', name: '原报工记录', owner: '生产主管', state: '待查看', title: '查看原报工记录',
      detail: '按生产单 + 工序查看原报工的数量与记录时间；现有工序级明细在生产报工页。',
      facts: [['生产单', top?.productionOrderNo ?? '—'], ['实报数量', num(top?.actualQty)], ['产品', top?.productName ?? '—']],
      href: '#reporting', action: '进入报工工作区'},
    {id: 'quality', number: '03', name: '质量核对', owner: '质量人员', state: '待查看', title: '查看质量资料',
      detail: '差异是否由报废/返工引起，要在不合格处置里看；本页不推断。',
      facts: [['相关资料', '质量记录待选择'], ['批次', top?.batchNo ?? '—']],
      href: '#quality-case', action: '进入质量工作区'},
    {id: 'followup', number: '04', name: '后续处理', owner: '负责人员', state: '待核对', title: '查看更正与恢复事项',
      detail: '更正不改原记录：登记更正记录并保留原报工留痕。',
      facts: [['处理事项', '生产记录差异'], ['最近更新', top?.updatedAt ?? '—']],
      href: '#correction-recovery', action: '进入更正工作区'},
  ];
  const current = steps.find(step => step.id === selected) || steps[0];

  return <main className="oj">
    <header className="oj-header">
      <div>
        <p>生产工作台 / 记录更正跟进</p>
        <h1>生产记录差异跟进</h1>
        <span>{loading ? '正在读取差异记录…' : `全库 ${total} 单存在计划与实报差异`}</span>
      </div>
      <button type="button" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>

    <section className="oj-order" aria-label="差异概况">
      <div><span>生产单</span><strong>{loading ? '…' : (top?.productionOrderNo || '—')}</strong><small>{top?.productName || '—'}</small></div>
      <div><span>计划量</span><strong>{loading ? '…' : num(top?.plannedQty)}</strong><small>排产计划数量</small></div>
      <div><span>实报量</span><strong>{loading ? '…' : num(top?.actualQty)}</strong><small>{top?.batchNo || '—'}</small></div>
      <div><span>差异</span><strong>{loading ? '…' : num(top?.diffQty)}</strong><small>计划 − 实报；原因待核实</small></div>
    </section>

    <section className="oj-journey">
      <header><div><h2>差异跟进环节</h2><p>选择环节查看工作内容。</p></div><span>发现差异 → 原报工 → 质量核对 → 后续处理</span></header>
      <nav aria-label="差异跟进环节">{steps.map(step => <button type="button" key={step.id} aria-pressed={current.id === step.id} onClick={() => setSelected(step.id)}><b>{step.number}</b><span><strong>{step.name}</strong><small>{step.owner}</small></span><em>{step.state}</em></button>)}</nav>
    </section>

    <section className="oj-detail" aria-live="polite">
      <div>
        <p className="oj-kicker">{current.name} · {current.owner}</p>
        <h2>{current.title}</h2>
        <p>{err ? `读取失败：${err}` : current.detail}</p>
        <dl>{current.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <small>此处为业务核对，各工作区对照尚未关联；进入后请重新选择相应记录。</small>
      </div>
      <a href={current.href} onClick={() => onOpen?.(current.href.slice(1))}>{current.action} <span aria-hidden="true">→</span></a>
    </section>

    <aside className="oj-next">
      <div><strong>报工数量更正对比</strong><p>查看原报工与拟更正数量的核对。</p></div>
      <a href="#report-correction-preview">查看更正对比 →</a>
    </aside>
  </main>;
}
