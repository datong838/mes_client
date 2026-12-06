// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {AXES, monthOf, MAT_LIST, COLOR_LIST} from './calendarData';
import './calendar.css';

// 一个组件渲染三个路由（订单/产量/材质），材质页内含「色质」子维度。
export function CalendarPage({axis}) {
  const cfg = AXES[axis];
  const [sub, setSub] = useState('material');            // 仅材质页使用
  const [picked, setPicked] = useState(5);
  const axisKey = axis === 'material' ? sub : axis;
  const cells = useMemo(() => monthOf(axis, axis === 'material' ? sub : null), [axis, sub]);
  const day = cells.find(c => c.d === picked) || cells[0];
  const over = cells.filter(c => c.load > cfg.cap);
  const total = Math.round(cells.reduce((s, c) => s + c.load, 0) * 10) / 10;
  const switches = cells.reduce((s, c) => s + c.switches, 0);

  const toneOf = c => (c.load > cfg.cap ? 'over' : c.load > cfg.cap * 0.85 ? 'near' : c.load > 0 ? 'ok' : 'idle');
  const weekday = d => ['日', '一', '二', '三', '四', '五', '六'][(d + 6) % 7]; // 2026-11-01 是周日
  const firstGap = (new Date(2026, 10, 1).getDay() + 6) % 7;  // 周日=0 → 周一为首列时补 6 格

  return <div className="cal">
    <header className="cal-head">
      <div>
        <p className="eyebrow">{cfg.eyebrow}</p>
        <h1>{cfg.title}</h1>
        <p className="cal-sub">{cfg.sub}</p>
      </div>
      <div className="cal-sum" role="group" aria-label="本月概况">
        <div><span>本月{cfg.unit}</span><strong>{total} {cfg.capUnit}</strong><small>30 天合计</small></div>
        <div><span>超日产能</span><strong>{over.length} 天</strong><small>日产能 {cfg.cap} {cfg.capUnit}</small></div>
        <div><span>{axis === 'material' ? '切换次数' : '满负荷'}</span><strong>{axis === 'material' ? switches : cells.filter(c => c.load > cfg.cap * 0.85).length}{axis === 'material' ? ' 次' : ' 天'}</strong><small>{axis === 'material' ? '换棒/换色，越少越好' : '≥85% 日产能'}</small></div>
      </div>
    </header>

    <nav className="cal-nav" aria-label="日历维度">
      <a href="#order-calendar" aria-current={axis === 'order' ? 'page' : undefined}>订单日历</a>
      <a href="#production-calendar" aria-current={axis === 'output' ? 'page' : undefined}>产量日历</a>
      <a href="#material-calendar" aria-current={axis === 'material' ? 'page' : undefined}>材质 / 色质</a>
      {axis === 'material' && <span className="cal-subtabs" role="group" aria-label="材质或色质">
        <button type="button" aria-pressed={sub === 'material'} onClick={() => setSub('material')}>按材质</button>
        <button type="button" aria-pressed={sub === 'color'} onClick={() => setSub('color')}>按色质</button>
      </span>}
      <span className="cal-src">读取族：planning.calendar.read(axis={axis === 'material' ? sub : axis === 'output' ? 'output' : 'order'})</span>
    </nav>

    <div className="cal-layout">
      <section className="cal-grid-wrap" aria-label="月历">
        <div className="cal-grid">
          {['一', '二', '三', '四', '五', '六', '日'].map(w => <div key={w} className="cal-dow">{w}</div>)}
          {/* 月初补空格：2026-11-01 是周日，前面空 6 格，否则整月错位一天 */}
          {Array.from({length: firstGap}).map((_, i) => <div key={`gap-${i}`} className="cal-blank" aria-hidden="true" />)}
          {cells.map(c => <button type="button" key={c.d} className={`cal-cell is-${toneOf(c)}${c.d === picked ? ' is-picked' : ''}`}
            onClick={() => setPicked(c.d)} aria-label={`${c.d} 日 ${c.load} ${cfg.capUnit}`}>
            <span className="cal-day">{c.d}<em>{weekday(c.d)}</em></span>
            <strong>{c.load}<small>{cfg.capUnit}</small></strong>
            <span className="cal-meta">{c.items.length} 单{axis === 'material' ? ` · 换 ${c.switches}` : ''}</span>
          </button>)}
        </div>
        <p className="cal-legend">
          <i className="is-ok" />正常 <i className="is-near" />≥85% <i className="is-over" />超产能 <i className="is-idle" />空
          <span>格子里的数字是当日{cfg.unit}量；点格子看清单。</span>
        </p>
      </section>

      <aside className="cal-detail" aria-label={`${day.d} 日明细`}>
        <header className="cal-detail-head">
          <div><small>2026-11 · 星期{weekday(day.d)}</small><strong>{day.d} 日</strong></div>
          <span className={`cal-load is-${toneOf(day)}`}>{day.load} / {cfg.cap} {cfg.capUnit}</span>
        </header>
        {day.load > cfg.cap && <p className="cal-warn"><Warning size={15} />超日产能 {day.load - cfg.cap} {cfg.capUnit}：再插单要顺延或加线。</p>}
        <ul className="cal-items">{day.items.map((it, i) => <li key={i}>
          <a className="cal-item-no" href="#sales-orders" title="去订单页看这张单的交期与未交量">{it.no}</a>
          <span className="cal-item-main">{it.customer}<small>{it.mat} · {it.color}</small></span>
          <em>{it.qty} {cfg.capUnit}</em>
          <i className={`cal-tag is-${it.state === '逾期风险' ? 'bad' : it.state === '已完工' ? 'ok' : 'run'}`}>{it.state}</i>
        </li>)}</ul>

        <div className="cal-block">
          <p className="cal-block-head"><strong>{axis === 'material' ? '切换成本' : '这一天怎么读'}</strong><small>{axis === 'material' ? '换棒清洗 / 洗槽' : '只读'}</small></p>
          {axis === 'material'
            ? <p className="cal-note">当日换 {day.switches} 次。换材质要换棒清洗、换色要洗槽，同色连排能省一次；这里只提示，优化仍由计划员在排程台决定。</p>
            : <p className="cal-note">数字是当日{cfg.unit}量，不是库存；点单号去对应页面办理，本页不提供修改。</p>}
        </div>

        <details className="cal-fold">
          <summary>数据从哪来</summary>
          <ul>
            <li><strong>排程与报工</strong><span>同一份数据按维度投影，四个日历不各存一份，避免"日历说 800、报工说 780"。</span></li>
            <li><strong>{axis === 'material' ? '材质 / 色质' : '数量'}</strong><span>{axis === 'material' ? '取自排程行的材质与表面色质（老侧 iColor）。' : '取自排程行与报工实际产出。'}</span></li>
          </ul>
        </details>
        <details className="cal-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改交期</strong><span>走订单交期变更草稿。</span></li>
            <li><strong>不排产</strong><span>调顺序、换设备去排程台。</span></li>
            <li><strong>不改数量</strong><span>产量来自报工，不能在这里补数。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
