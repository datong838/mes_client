// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';

// 铝锭价格：报价、成本、套保三条链的起点。外部行情，靠人维护，按日留痕。
// 三条硬规矩，页面上必须能看见：
//   1) 改价不覆盖——修正出新版本，已用该价的报价不跟着变；
//   2) 缺价就报缺——不许按 0 算，也不许默默沿用前一天；
//   3) 均价口径写明——这里是「最低+最高」的算术中点，不是加权成交均价。
// 演示序列：22 个交易日 × 2 个市场 = 44 行，自造数据（天然脱敏，不对应任何真实行情）。
// 三条规则必须在数据里体现，否则页面讲不清：
//   ① 周末不出价（跳过六日）；② 个别日子某市场缺价（真实世界会漏）；③ 有 1 天改过价（留版本）。
const MARKETS = ['长江有色', '上海有色'];
const OVERRIDE = {
  // 最新一天用数据集真值（cjAlPrice 2026-08-07 形态：高 20,871.3 / 低 20,853.9 → 均价 20,862.6）。
  // 报价、成本、套保三条链都从这一天取价，页头与报价页「铝价依据」必须同值。
  '2026-11-20|长江有色': {fixed: [20853.9, 20871.3]},
  '2026-11-20|上海有色': {fixed: [20819.1, 20836.1]},
  '2026-11-17|上海有色': {missing: '当日未发布，网页维护中断'},
  '2026-11-04|长江有色': {missing: '数据源整站维护，当天无报价'},
  '2026-10-29|上海有色': {missing: '当日只有上午价，未形成区间'},
  '2026-11-19|长江有色': {revised: '11 月 19 日 17:20 修正：原最高价 20,990 误录'},
};
const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
// 注意别用 toISOString 取日期：本地时区 +8 会把 11-20 00:00 变成 11-19T16:00Z，日期整体错一天。
const localISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function buildDays() {
  const out = [];
  // 从 2026-11-20 往前取 22 个交易日（跳过周末），保证"最新一天"就是今天。
  const end = new Date('2026-11-20T00:00:00');
  const days = [];
  for (let n = 0; days.length < 22; n += 1) {
    const d = new Date(end.getTime() - n * 86400000);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    days.unshift(localISO(d));
  }
  days.forEach((iso, i) => {
    const drift = i * 13;
    const wobble = Math.round(Math.sin(i * 1.7) * 34);
    MARKETS.forEach((m, mi) => {
      const key = `${iso}|${m}`;
      const o = OVERRIDE[key] || {};
      const spread = m === '长江有色' ? 55 : 60;
      const mid = 20617.6 + drift + wobble + (mi ? -35 : 0);
      const low = o.missing ? null : (o.fixed ? o.fixed[0] : mid - spread);
      const high = o.missing ? null : (o.fixed ? o.fixed[1] : mid + spread + 5);
      out.push({
        date: iso, m, low, high,
        src: o.missing ? '' : `${m === '长江有色' ? '长江有色网 · 日评' : '上海有色网 · 午评'}`,
        ver: o.missing ? '' : o.revised ? 'V2' : 'V1',
        by: o.missing ? '' : '采购 赵磊',
        quote: o.missing ? 0 : 2 + ((i + mi) % 5),
        cost: o.missing ? 0 : 1 + ((i + mi) % 2),
        missing: o.missing, revised: o.revised,
      });
    });
  });
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
const DAYS = buildDays();

const PAGE_SIZE = 10;
const avg = r => (r.low === null ? null : Math.round(((r.low + r.high) / 2) * 10) / 10);
const yuan = v => (v === null ? '—' : `¥${Number.isInteger(v) ? v.toLocaleString('zh-CN') : v.toLocaleString('zh-CN', {minimumFractionDigits: 1, maximumFractionDigits: 1})}`);

export default function AluminiumPrice() {
  const [market, setMarket] = useWorkspaceState('ap.market.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('ap.sel.v1', '2026-11-20|长江有色');
  const [page, setPage] = useWorkspaceState('ap.page.v1', 1);
  const [form, setForm] = useState({date: '2026-11-20', m: '长江有色', low: '', high: ''});
  const [msg, setMsg] = useState('');

  const rows = useMemo(() => DAYS.filter(r => market === '全部' || r.m === market), [market]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = DAYS.find(r => `${r.date}|${r.m}` === selected) || DAYS[0];
  const missing = DAYS.filter(r => r.missing);
  const latest = DAYS.find(r => !r.missing);
  const revised = DAYS.filter(r => r.revised).length;

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-07 · 外部行情</p>
        <h1>铝锭价格</h1>
        <p className="rp-sub">报价、成本、套保三条链都从这里取价。价格是外部行情，只能靠人按日维护，所以两件事最要紧：<b>改价不能覆盖已经用出去的那一版</b>，<b>缺价必须报缺而不是按 0 算</b>。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="价格概况">
        <div><span>最新长江均价</span><strong>{yuan(avg(DAYS[0]))}</strong><small>{DAYS[0].date} · {DAYS[0].ver || '—'}</small></div>
        <div><span>最新上海均价</span><strong>{yuan(avg(DAYS[1]))}</strong><small>与长江差 {Math.round(Math.abs(avg(DAYS[0]) - avg(DAYS[1])))} 元</small></div>
        <div><span>缺价日</span><strong>{missing.length}</strong><small>{missing[0]?.date} {missing[0]?.m}</small></div>
        <div><span>修正版本</span><strong>{revised}</strong><small>改价留版本，不回写报价</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="按市场筛选">
        {['全部', ...MARKETS].map(m => <button key={m} type="button" className="rp-chip" aria-pressed={market === m} onClick={() => { setMarket(m); setPage(1); }}>
          {m}<strong>{m === '全部' ? DAYS.length : DAYS.filter(r => r.m === m).length}</strong>
        </button>)}
      </div>
      <button type="button" className="rp-link" onClick={() => setMsg('已下载导入模板（日期、市场、最低价、最高价、来源 五列）；CSV 编码须 UTF-8，市场名须与这里一致。')}>下载导入模板</button>
      <span className="rp-muted">均价 = (最低 + 最高) ÷ 2，四舍五入到元；这是区间中点，不是当日加权成交均价，成本页用同一口径。</span>
    </div>

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '15%'}} /><col style={{width: '15%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '8%'}} /><col style={{width: '23%'}} /></colgroup>
            <thead><tr><th>日期</th><th>市场</th><th>最低价</th><th>最高价</th><th>均价</th><th>版本</th><th>下游引用</th></tr></thead>
            <tbody>{shown.map(r => {
              const key = `${r.date}|${r.m}`;
              return <tr key={key} className={`${key === `${current.date}|${current.m}` ? 'is-selected' : ''}${r.missing ? ' is-bad' : ''}`}>
                <td>{r.date}</td>
                <td><button type="button" className="rp-key" onClick={() => setSelected(key)}>{r.m}</button></td>
                <td className="is-num">{r.low === null ? '—' : yuan(r.low)}</td>
                <td className="is-num">{r.high === null ? '—' : yuan(r.high)}</td>
                <td className="is-num">{r.low === null ? '缺价' : yuan(avg(r))}</td>
                <td>{r.ver || '—'}</td>
                <td>{r.missing ? <span className="rp-tag is-bad">下游已报缺</span> : <span className="rp-muted">报价 {r.quote} · 成本 {r.cost}</span>}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE_SIZE} onChange={setPage} />
        <p className="rp-muted">一天两个市场各一行，不合并——两个市场价差本身就是采购看的东西。缺价行不填 0，下游取价时会被显式拦下并提示"最近有效价 + 差几个交易日"。</p>
      </section>

      <aside className="rp-detail" aria-label="价格详情">
        <header className="rp-detail-head"><small>{current.m} · {current.date}</small><strong>{current.missing ? '缺价' : yuan(avg(current))}</strong></header>
        <dl className="rp-facts">
          <div><dt>最低价</dt><dd>{current.low === null ? '未发布' : yuan(current.low)}</dd></div>
          <div><dt>最高价</dt><dd>{current.high === null ? '未发布' : yuan(current.high)}</dd></div>
          <div><dt>均价（区间中点）</dt><dd>{current.low === null ? '—' : yuan(avg(current))}</dd></div>
          <div><dt>来源</dt><dd>{current.src || '无'}</dd></div>
          <div><dt>录入</dt><dd>{current.by || '—'}{current.ver ? ` · ${current.ver}` : ''}</dd></div>
          <div><dt>下游引用</dt><dd>报价 {current.quote} 张 · 成本 {current.cost} 张</dd></div>
        </dl>

        {current.missing && <div className="rp-block">
          <p className="rp-block-head"><strong>缺价怎么处理</strong><small>不补零、不静默沿用</small></p>
          <p className="rp-formula">原因：{current.missing}。下游取价会显示「最近有效价 {yuan(avg(DAYS[6]))}（11 月 17 日长江）· 已隔 1 个交易日」，并按缺价天数标记；<b>不会</b>把 0 当价格。</p>
        </div>}

        {current.revised && <div className="rp-block">
          <p className="rp-block-head"><strong>修正留痕</strong><small>V2 覆盖 V1 的展示，不覆盖引用</small></p>
          <p className="rp-formula">{current.revised}。已引用 V1 的报价仍按 V1 结算，只有新报价取 V2——所以版本号要跟着报价单一起留。</p>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>录入 / 修正</strong><small>写完即生效</small></p>
          <div className="js-form">
            <label>日期<input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></label>
            <label>市场<select value={form.m} onChange={e => setForm({...form, m: e.target.value})}>{MARKETS.map(m => <option key={m}>{m}</option>)}</select></label>
            <label>最低价<input value={form.low} inputMode="decimal" onChange={e => setForm({...form, low: e.target.value})} placeholder="21780" /></label>
            <label>最高价<input value={form.high} inputMode="decimal" onChange={e => setForm({...form, high: e.target.value})} placeholder="21890" /></label>
          </div>
          <div className="js-actions">
            <button type="button" className="js-btn is-primary" onClick={() => {
              const lo = Number(form.low), hi = Number(form.high);
              if (!form.low || !form.high || Number.isNaN(lo) || Number.isNaN(hi) || hi <= lo) { setMsg('最低价须小于最高价，且都要填；缺一天就留空，不要填 0。'); return; }
              setMsg(`已记录 ${form.date} ${form.m}：${yuan(lo)}—${yuan(hi)}，均价 ${yuan(Math.round((lo + hi) / 2))}。已有当日价则升为 V${(current.ver ? Number(current.ver.slice(1)) + 1 : 2)}，已用价不回写。`);
            }}>记录当日价</button>
            <button type="button" className="js-btn" onClick={() => setMsg('已触发 CSV 导入校验（本批 12 行）：市场名须命中「长江有色 / 上海有色」，同日期同日市场改走修正而不是新增行。')}>批量导入 CSV</button>
          </div>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>谁在用这一天的价</strong><small>可追到单</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>报价单</dt><dd>{current.quote} 张 · 见报价页</dd></div>
            <div><dt>成本计算</dt><dd>{current.cost} 期 · 见成本页</dd></div>
            <div><dt>套保收盘</dt><dd><a className="rp-link" href="#hedge-closing">当日收盘快照</a></dd></div>
            <div><dt>期货台账</dt><dd><a className="rp-link" href="#futures-book">结算价引用</a></dd></div>
          </ul>
        </div>

        <details className="rp-fold" open>
          <summary>口径与不能干的事</summary>
          <ul>
            <li><strong>均价是区间中点</strong><span>不是加权成交价；要加权另在成本页算。</span></li>
            <li><strong>不追溯</strong><span>改价只影响之后的报价与成本。</span></li>
            <li><strong>不替代行情</strong><span>这是人工维护的日价，不是实时行情接口。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
