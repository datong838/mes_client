// @ts-nocheck — 视觉稿移植（九十五节）；2026-12-10 接真数据
/**
 * 查看派工安排与现场交接 —— 数据来自 /api/tnet/page/dispatchRead
 *
 * 老库**没有派工单表**：本视图由完工明细（produceFinishDetails）按 (工序, 人, 日期) 聚合反推，
 * 所以它是「事后视图」而不是「事前派工」——页面必须说清楚这一点，不能让人误以为是派工单。
 * 真实字段：工序码(gydm) / 操作人 / 完工日期 / 产出 kg / 产出支数 / 工时 / 明细记录数
 * 缺：设备名、材料、班组、班次 → 显示「来源缺失」
 * 注意 total 是「本次聚合出的条数」，不是库存总量。
 */
import React, { useEffect, useMemo, useState } from 'react';
import './dispatchRead.css';

const dash = (v) => (v === null || v === undefined || v === '' ? '来源缺失' : String(v));
const num = (v, d = 2) => (v == null ? '来源缺失' : Number(v).toLocaleString('zh-CN', { maximumFractionDigits: d }));

export default function DispatchRead() {
  const [items, setItems] = useState([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  const [handoffView, setHandoffView] = useState('equipment');
  const [checks, setChecks] = useState({});

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/page/dispatchRead?pageSize=100')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        setItems(d.items || []); setNote(d.note || '');
        const f = (d.items || [])[0];
        if (f && !(d.items || []).some((x) => x.id === selected)) setSelected(f.id);
      })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const cur = items.find((x) => x.id === selected) || items[0] || null;
  const marked = (cur && checks[cur.id]) || [];
  const toggleCheck = (id) => setChecks((previous) => {
    const values = previous[cur?.id] || [];
    return { ...previous, [cur?.id]: values.includes(id) ? values.filter((v) => v !== id) : [...values, id] };
  });
  const sumKg = useMemo(() => items.reduce((a, x) => a + (Number(x.outputKg) || 0), 0), [items]);
  const sumPcs = useMemo(() => items.reduce((a, x) => a + (Number(x.outputPcs) || 0), 0), [items]);

  return <main className="drd-page">
    <header className="drd-header"><div><p>计划与排程 / 派工交接</p><h1>查看派工安排与现场交接</h1><span>按工序、操作人和完工日期查看完工聚合；这是事后视图，不是派工单。</span></div><a href="#planning-journey">返回计划跟进</a></header>
    <div className="drd-notice">现有数据没有派工单表：本页由完工明细按（工序、人、日期）聚合反推，状态一律为「已完成」。设备、材料、班组、班次现有数据未提供，显示「来源缺失」。</div>

    <section className="drd-summary">
      <div><span>聚合条数</span><strong>{items.length}</strong><small>按完工日期倒序取最近记录</small></div>
      <div><span>产出合计</span><strong>{num(sumKg, 1)} kg</strong><small>{num(sumPcs, 0)} 支</small></div>
      <div><span>视图性质</span><strong>完工反推</strong><small>不等于事前派工安排</small></div>
    </section>

    {loading && <p>正在读取完工聚合…</p>}
    {error && <p>读取失败：{error}</p>}

    <div className="drd-layout">
      <section className="drd-card">
        <h2>选择工序任务</h2>
        <p>每条 = 一个（工序 × 操作人 × 日期）组合。</p>
        <div className="drd-options" aria-label="工序任务">{items.map((x) => <button key={x.id} type="button" aria-pressed={selected === x.id} onClick={() => { setSelected(x.id); setHandoffView('equipment'); }}>
          <span>工序 {dash(x.workCenter)} · {dash(x.operator)}{x.skill90d ? <i className="drd-skill" title={`本工序近90天：出勤 ${x.skill90d.days} 天，累计 ${Math.round(x.skill90d.totalMinutes / 60)} 小时（statWorkerDaily 真实口径）`}>★{x.skill90d.days}天</i> : null}</span>
          <small>{dash(x.plannedStart)}　/　产出 {num(x.outputKg, 1)} kg</small>
        </button>)}</div>
      </section>

      {cur && <section className="drd-card drd-detail" aria-live="polite">
        <div className="drd-detail-head"><div><p className="drd-kicker">工序 {dash(cur.workCenter)} / {dash(cur.plannedStart)}</p><h2>{dash(cur.operator)} 的完工记录{cur.skill90d ? <i className="drd-skill" title={`本工序近90天：出勤 ${cur.skill90d.days} 天，累计 ${Math.round(cur.skill90d.totalMinutes / 60)} 小时`}>★{cur.skill90d.days}天</i> : null}</h2></div><span className="drd-status">已完成</span></div>
        <h3>完工聚合</h3>
        <dl className="drd-facts">
          <div><dt>完工日期</dt><dd>{dash(cur.plannedStart)}</dd></div>
          <div><dt>工序码</dt><dd>{dash(cur.workCenter)}</dd></div>
          <div><dt>产出重量</dt><dd>{num(cur.outputKg, 2)} kg</dd></div>
          <div><dt>产出支数</dt><dd>{num(cur.outputPcs, 0)} 支</dd></div>
          <div><dt>工时</dt><dd>{cur.workHour ? `${num(cur.workHour, 2)} 小时` : '来源缺失'}</dd></div>
          <div><dt>明细记录</dt><dd>{cur.records ? `${cur.records} 条` : '来源缺失'}</dd></div>
          <div><dt>计划设备</dt><dd>来源缺失</dd></div>
          <div><dt>计划材料</dt><dd>来源缺失</dd></div>
        </dl>
        <div className="drd-actual"><span>视图性质</span><strong>完工反推</strong><p>数据来自报工完工明细，只能说明「已经做过什么」，不能说明「当时计划派给谁」；事前派工安排现有数据没有记录。</p></div>
        <div className="drd-next">
          <h3>交接核对</h3>
          <p>设备、人员、材料三项在现有数据均无对应字段，勾选只记录本页已查看，不改变任何业务状态。</p>
          <nav className="drd-handoff-tabs" aria-label="交接核对视角">{([['equipment', '设备'], ['person', '人员'], ['material', '材料']]).map(([id, label]) => <button key={id} type="button" aria-pressed={handoffView === id} onClick={() => setHandoffView(id)}>{label}</button>)}</nav>
          <div className="drd-handoff-detail" aria-live="polite"><strong>{handoffView === 'equipment' ? '计划设备' : handoffView === 'person' ? '计划班组' : '计划材料'}</strong><p>来源缺失</p><small>该字段现有数据未提供；如需核对，请到设备与材料工作区按实际单据查。</small></div>
          <div className="drd-checklist"><strong>交接核对记录</strong><p>针对工序 {dash(cur.workCenter)} / {dash(cur.operator)} 勾选已查看的内容：{marked.length} / 3</p>
            {([['equipment', '设备与现场状态'], ['person', '班组与到岗人员'], ['material', '材料数量与可用状态']]).map(([id, label]) => <label key={id}><input type="checkbox" checked={marked.includes(id)} onChange={() => toggleCheck(id)} />{label}</label>)}
            <small>勾选用于当前页面核对，不代表现场确认或派工下达。</small>
          </div>
          <a href="#shop-floor">查看现场任务 →</a><small>进入工作区后请重新选择生产单；页面不会自动带入。</small>
        </div>
      </section>}
    </div>
    {note && <p className="drd-notice">{note}</p>}
  </main>;
}
