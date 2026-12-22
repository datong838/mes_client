// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {AXES, fetchCalendar, EMPTY_CALENDAR} from './calendarData';
import './calendar.css';
// 2026-12-22 前后承接链入口样式（全站 .doc-chain-links 范式，与现货平衡页同参）。
// 模块级不能碰 document（node 环境导入会炸），在 useEffect 内惰性创建。
const CHAIN_CSS = '.rp-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 6px;font-size:11.5px}.rp-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}.rp-chain-links a:hover{text-decoration:underline}@media(max-width:820px){.rp-chain-links a{white-space:normal}}';

// 一个组件渲染三个路由（订单/产量/材质），材质页内含「色质」子维度。
export function CalendarPage({axis}) {
  const cfg = AXES[axis];
  const [sub, setSub] = useState('material');            // 仅材质页使用
  const [picked, setPicked] = useState(5);
  const axisKey = axis === 'material' ? sub : axis;
  const [data, setData] = useState(EMPTY_CALENDAR);
  const [err, setErr] = useState('');
  const apiAxis = axis === 'material' ? sub : axis;
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CHAIN_CSS;
    document.head.append(el);
    return () => el.remove();
  }, []);
  useEffect(() => {
    let alive = true; setErr('');
    fetchCalendar(apiAxis).then(d => { if (alive) setData(d); }).catch(e => { if (alive) { setData(EMPTY_CALENDAR); setErr(String(e?.message || e)); } });
    return () => { alive = false; };
  }, [apiAxis]);
  const cells = data.cells;
  const unit = data.unit || '';
  const capKnown = data.capKnown === true;
  const cap = data.cap;
  const day = cells.find(c => c.d === picked) || cells[0];
  const total = Math.round(cells.reduce((s, c) => s + c.load, 0) * 10) / 10;
  const switches = cells.reduce((s, c) => s + c.switches, 0);
  const loadDays = cells.filter(c => c.load > 0).length;

  // 真库没有日产能标准（capacity_revision / resource_calendar_* / shift_calendar 全 0），只分「有量/空」。
  const toneOf = c => (c.load > 0 ? 'ok' : 'idle');
  const weekday = d => ['日', '一', '二', '三', '四', '五', '六'][(d + 6) % 7]; // 2026-11-01 是周日
  const firstGap = (new Date(2026, 10, 1).getDay() + 6) % 7;  // 周日=0 → 周一为首列时补 6 格

  return <div className="cal">
    {/* 2026-12-22 前后承接（订单日历锚 SAL-03 订单与批次交付段）：日历是交付段的交期看板，
        与订单页互为同段视图。只给订单轴放链入口（产量/材质轴归各自生产段，不挂销售链）。 */}
    {axis === 'order' && <div className="doc-chain-links rp-chain-links">
      <a href="#/page/sales-orders">← 去订单页看明细与未交量</a>
      <a href="#/page/order-transfer">改用库存或替代规格交付 →</a>
    </div>}
    <header className="cal-head">
      <div>
        <p className="eyebrow">{cfg.eyebrow}</p>
        <h1>{cfg.title}</h1>
        <p className="cal-sub">{cfg.sub}</p>
      </div>
      <div className="cal-sum" role="group" aria-label="本月概况">
        <div><span>本月{cfg.unit}</span><strong>{total} {unit}</strong><small>按本月天数合计</small></div>
        <div><span>有量天数</span><strong>{loadDays} 天</strong><small>{capKnown ? '日产能 ' + cap + ' ' + unit : '现有数据没有日产能标准'}</small></div>
        <div><span>{axis === 'material' ? '切换次数' : '峰值日'}</span><strong>{axis === 'material' ? switches + ' 次' : (data.summary?.peak ?? 0) + ' ' + unit}</strong><small>{axis === 'material' ? '按当日材质种类数推算' : '本月单日最高'}</small></div>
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
      <span className="cal-src">数据：/api/tnet/page/calendar-reality?axis={apiAxis}</span>
    </nav>

    <div className="cal-layout">
      <section className="cal-grid-wrap" aria-label="月历">
        <div className="cal-grid">
          {['一', '二', '三', '四', '五', '六', '日'].map(w => <div key={w} className="cal-dow">{w}</div>)}
          {/* 月初补空格：2026-11-01 是周日，前面空 6 格，否则整月错位一天 */}
          {Array.from({length: firstGap}).map((_, i) => <div key={`gap-${i}`} className="cal-blank" aria-hidden="true" />)}
          {cells.map(c => <button type="button" key={c.d} className={`cal-cell is-${toneOf(c)}${c.d === picked ? ' is-picked' : ''}`}
            onClick={() => setPicked(c.d)} aria-label={`${c.d} 日 ${c.load} ${unit}`}>
            <span className="cal-day">{c.d}<em>{weekday(c.d)}</em></span>
            <strong>{c.load}<small>{unit}</small></strong>
            <span className="cal-meta">{axis === 'order' ? '当日到期' : axis === 'output' ? `${c.count ?? 0} 单报工` : `${c.count ?? 0} 项 · 换 ${c.switches}`}</span>
          </button>)}
        </div>
        <p className="cal-legend">
          <i className="is-ok" />有量 <i className="is-idle" />空
          <span>格子里的数字是当日{cfg.unit}量；现有数据没有日产能标准，本页不判定超产能；点格子看清单。</span>
        </p>
      </section>

      <aside className="cal-detail" aria-label={`${day.d} 日明细`}>
        <header className="cal-detail-head">
          <div><small>2026-11 · 星期{weekday(day.d)}</small><strong>{day.d} 日</strong></div>
          <span className={`cal-load is-${toneOf(day)}`}>{day.load} {unit}</span>
        </header>
        {capKnown && day.load > cap && <p className="cal-warn"><Warning size={15} />超日产能 {Math.round((day.load - cap) * 10) / 10} {unit}：再插单要顺延或加线。</p>}
        <ul className="cal-items">{day.items.map((it, i) => <li key={i}>
          <a className="cal-item-no" href="#sales-orders" title="去订单页看这张单的交期与未交量">{it.no}</a>
          <span className="cal-item-main">{it.customer}<small>{it.mat} · {it.color}</small></span>
          <em>{it.qty} {unit}</em>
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
