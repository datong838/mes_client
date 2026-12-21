// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useEffect, useState} from 'react';
import './costHistory.css';

/**
 * 查看历史期间成本
 *
 * 真实来源：/api/tnet/page/costHistory?list=periods —— 只列「盘点明细真有行」的期间：
 *   2024-08（2,121 行 / ¥10,458.66）、2024-07（1,073 行 / ¥12,055.14）
 *
 * 老库这三件事没有来源，页面如实写「来源缺失」，不编单号：
 *   ① 封存记录编号 / 记录版本 / 来源截止 / 责任岗：老库没有成本封存台账；
 *   ② 人工成本：produceWorkers 只有工时没有单价，折算要业务给工价，所以不计入；
 *   ③ 能源成本：没有能源单价表，也不计入。
 * 期间状态写「未封存」——kjqj 的结账标志 84 期全为 0，从没结过账，所以不存在「已封存」。
 */
const yuan = (cents) => `¥ ${(Number(cents || 0) / 100).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
const MISSING = '来源缺失';

export default function CostHistory() {
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  const [view, setView] = useState('composition');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/page/costHistory?list=periods')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { if (alive) setPeriods(Array.isArray(d?.periods) ? d.periods : []); })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const current = periods.find((p) => p.period === selected) || periods[0] || null;
  const prev = current ? periods[periods.indexOf(current) + 1] || null : null;
  const diffCents = current && prev ? current.materialCents - prev.materialCents : null;

  return <main className="chd-page">
    <header className="chd-header"><div><p>财务成本 / 历史期间</p><h1>查看历史期间成本</h1><span>选择期间，查看来源截止、版本和成本组成。</span></div><a href="#/page/costing">← 上一环节：成本核算与用途链</a><a href="#/page/cost-comparison">下一环节：两期成本对比 →</a></header>
    <div className="chd-notice">本页只读已封存期间记录：查看不会修改封存资料、不会发布成本，也不重算历史金额。{loading ? '正在读取现有数据成本期间…' : error ? `读取失败：${error}` : `现有数据只有 ${periods.length} 个期间有盘点成本数据，人工与能源成本没有来源，不计入。`}</div>
    <section className="chd-summary"><div><span>查看范围</span><strong>{loading ? '…' : `${periods.length} 个历史期间`}</strong><small>仅列盘点明细真有行的期间</small></div><div><span>成本口径</span><strong>材料成本</strong><small>盘点明细 price×hssl</small></div><div><span>人工 / 能源</span><strong>{MISSING}</strong><small>现有数据没有工价与能源单价</small></div></section>
    <div className="chd-layout"><section className="chd-card"><h2>选择历史期间</h2><p>每个期间显示对应的成本记录。</p><div className="chd-options" aria-label="历史成本期间">{periods.map((item) => <button key={item.period} type="button" aria-pressed={current?.period === item.period} onClick={() => setSelected(item.period)}><span>{item.label} · {item.period}</span><small>材料 {yuan(item.materialCents)} · {item.countLines.toLocaleString('zh-CN')} 行</small><small>{item.startDate} ~ {item.endDate} · 责任岗 {MISSING}</small></button>)}</div><div className="chd-current"><strong>当前期间草算</strong><p>当前草算需在成本工作区另行查看，不覆盖历史记录。</p><a href="#/page/costing">查看成本工作区 →</a></div></section>
      <section className="chd-card chd-detail" aria-live="polite">
      {!current ? <p>现有数据没有可查看的成本期间。</p> : <>
        <div className="chd-detail-head"><div><p className="chd-kicker">历史期间 / {current.label}</p><h2>{current.label}成本</h2></div><span>未封存</span></div>
        <dl className="chd-meta">
          <div><dt>封存记录编号</dt><dd>{MISSING}（现有数据没有成本封存台账）</dd></div>
          <div><dt>来源截止</dt><dd>{MISSING}</dd></div>
          <div><dt>记录版本</dt><dd>{MISSING}</dd></div>
          <div><dt>所属期间</dt><dd>{current.label}（{current.startDate} ~ {current.endDate}）</dd></div>
          <div><dt>责任岗</dt><dd>{MISSING}</dd></div>
          <div><dt>当前状态</dt><dd>未封存（现有数据结账标志 jz 全为 0，从未结账）</dd></div>
        </dl>
        <nav className="chd-view-tabs" aria-label="历史成本查看方式">{[['composition','成本组成'],['sources','来源与截止'],['compare','期间对照']].map(([id,label]) => <button key={id} type="button" aria-pressed={view===id} onClick={() => setView(id)}>{label}</button>)}</nav>
        <div aria-live="polite">
          {view==='composition' ? <>
            <h3>成本组成 · 人民币</h3>
            <dl className="chd-parts">
              <div><dt>材料</dt><dd>{yuan(current.materialCents)}（{current.countLines.toLocaleString('zh-CN')} 行盘点明细）</dd></div>
              <div><dt>人工</dt><dd>未计入（现有数据只有工时、没有工价）</dd></div>
              <div><dt>能源</dt><dd>未计入（现有数据没有能源单价）</dd></div>
              <div className="chd-total"><dt>对照合计（仅材料）</dt><dd>{yuan(current.materialCents)}</dd></div>
            </dl>
          </> : view==='compare' ? <div className="chd-period-compare"><strong>历史期间对照 · 人民币</strong>
            <p>{current.label}：{yuan(current.materialCents)}</p>
            {prev ? <p>{prev.label}：{yuan(prev.materialCents)}</p> : <p>没有更早的期间可比</p>}
            {diffCents !== null && <p>{current.label}较{prev.label}{diffCents >= 0 ? '增加' : '减少'} {yuan(Math.abs(diffCents))}</p>}
            <small>两期都只有材料成本可比；人工与能源未计入，不能据此判断总成本升降。</small>
          </div> : <div className="chd-source-detail"><strong>{current.label}来源</strong>
            <p>材料成本来自盘点明细 price×hssl；人工与能源没有来源，未计入。</p>
            <dl>
              <div><dt>盘点明细行数</dt><dd>{current.countLines.toLocaleString('zh-CN')} 行</dd></div>
              <div><dt>材料金额</dt><dd>{yuan(current.materialCents)}</dd></div>
              <div><dt>来源截止 / 版本</dt><dd>{MISSING}</dd></div>
              <div><dt>责任岗</dt><dd>{MISSING}</dd></div>
              <div><dt>当前草算</dt><dd>在成本工作区独立查看，不覆盖本历史记录。</dd></div>
            </dl>
          </div>}
        </div>
        <div className="chd-note"><strong>历史记录独立查看</strong><p>显示内容为现有真实盘点明细与金额；「未封存」是因为现有数据从来没结过账，不是本页未取到状态。</p></div>
        <small className="chd-hint">进入其他工作区后需重新选择期间，页面不会自动带入。</small>
      </>}
      </section></div>
  </main>;
}
