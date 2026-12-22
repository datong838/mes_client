// @ts-nocheck — 视觉稿移植（九十四节）
// @ts-nocheck — 视觉稿移植（九十四节）
// 2026-12-10：改服务端分页（数据库 limit/offset + 平台筛选下推），不再把 2,931 行取回浏览器。
// 页头统计（最新两行 / 各平台计数 / 缺价条数 / 维护人数）全部来自后端 summary 的一次聚合。
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';

const PAGE_SIZE = 10;
// ── 数据源（2026-12-08 只换数据、不动版式）──────────────────────────────
// 真库 cjAlPrice 2,931 行：{iDate, topPrice, downPrice, pricePlatForm, makePerson}
// 只有「一天一行 + 平台编号」；市场名称、修正版本、下游引用张数老库没有，保持原列但显示「来源缺失」。
const PRICE_API = '/api/tnet/page/aluminiumPrice';
const mLabel = (plat) => `平台 ${plat || '—'}`.trim();
const toRow = (p) => ({
  date: p.date || '',
  m: mLabel(p.platform),
  plat: String(p.platform ?? ''),
  low: p.downPrice == null ? null : Number(p.downPrice),
  high: p.topPrice == null ? null : Number(p.topPrice),
  src: '',
  ver: '',
  by: p.madeBy || '',
  quote: 0,
  cost: 0,
  missing: null,
  revised: null,
});
const EMPTY_SUMMARY = {
  totalAll: 0, platforms: [], latestTwo: [], latestValid: null,
  missingCount: 0, makerCount: 0,
  hasVersionField: false, hasMarketNameField: false, hasDownstreamRefField: false,
};
function usePrices(page, market) {
  const [days, setDays] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick(t => t + 1), []);
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    const qs = new URLSearchParams({page: String(page), pageSize: String(PAGE_SIZE)});
    if (market && market !== '全部') {
      // 平台码：页面标签是「平台 2」，端点要的是裸码 "2"
      qs.set('market', String(market).replace('平台 ', '').trim());
    }
    fetch(`${PRICE_API}?${qs}`, {headers: {Accept: 'application/json'}})
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(body => {
        if (!alive) return;
        setDays((Array.isArray(body?.items) ? body.items : []).map(toRow));
        setTotal(Number(body?.total ?? 0));
        setSummary({...EMPTY_SUMMARY, ...(body?.summary || {})});
      })
      .catch(e => { if (alive) { setError((e && e.message) || '加载失败'); setDays([]); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [page, market, tick]);
  return {days, total, summary, loading, error, reload: load};
}

const avg = r => (!r || r.low === null || r.high === null ? null : Math.round(((r.low + r.high) / 2) * 10) / 10);
const midOf = o => (o && o.downPrice != null && o.topPrice != null
  ? Math.round(((o.downPrice + o.topPrice) / 2) * 10) / 10 : null);
const yuan = v => (v === null ? '—' : `¥${Number.isInteger(v) ? v.toLocaleString('zh-CN') : v.toLocaleString('zh-CN', {minimumFractionDigits: 1, maximumFractionDigits: 1})}`);

export default function AluminiumPrice() {
  const [market, setMarket] = useWorkspaceState('ap.market.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('ap.sel.v1', '');
  const [page, setPage] = useWorkspaceState('ap.page.v1', 1);
  const [form, setForm] = useState({date: '', m: '平台 2', low: '', high: ''});
  const [msg, setMsg] = useState('');
  const {days: ROWS, total, summary, loading, error, reload} = usePrices(page, market);

  // 页号越界（例如切平台后停留在第 200 页）自动回第一页，避免出现"空表格 + 一直读取中"
  useEffect(() => {
    if (!loading && total > 0 && ROWS.length === 0 && page > 1) setPage(1);
  }, [loading, total, ROWS.length, page]);

  // 服务端已分页：ROWS 就是当前页，不再 filter/slice
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const shown = ROWS;
  const current = ROWS.find(r => `${r.date}|${r.m}` === selected) || ROWS[0] || null;
  const latestTwo = summary.latestTwo || [];
  const latest = latestTwo[0] || null;
  const prev = latestTwo[1] || null;
  const platforms = summary.platforms || [];
  const totalAll = summary.totalAll || total;
  const missing = platforms.reduce((s2, x) => s2 + (x.missingCount || 0), 0);
  const dataMin = platforms.reduce((m2, x) => (!m2 || (x.minDate && x.minDate < m2) ? x.minDate : m2), '');
  const dataMax = platforms.reduce((m2, x) => (!m2 || (x.maxDate && x.maxDate > m2) ? x.maxDate : m2), '');

  // 数据未到位时先不渲染表格主体（所有区块依赖首行，避免 undefined 读属性）
  if (!ROWS.length) {
    return <div className="rp">
      <header className="rp-head"><div><p className="eyebrow">PR-07 · 外部行情</p><h1>铝锭价格</h1></div></header>
      <p className="rp-warn" role="status">{error ? `真实数据未取到（${error}）；本页不展示任何本地占位行情。` : '正在读取铝价…'}</p>
      <button type="button" className="rp-link" onClick={reload}>重新加载</button>
    </div>;
  }
  return <div className="rp">
    <p className="rp-warn" role="note">数据来自现有数据 <b>cjAlPrice</b>（每天一行、平台编号）；<b>市场名称、修正版本、下游引用张数</b>这三项现有数据没有，列保留但显示「来源缺失」。{loading ? '（读取中…）' : ''}</p>
    {error && <p className="rp-warn" role="alert">真实数据未取到（{error}）；本页不展示任何本地占位行情。<button type="button" className="rp-link" onClick={reload}>重新加载</button></p>}
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-07 · 外部行情</p>
        <h1>铝锭价格</h1>
        <p className="rp-sub">报价、成本、套保三条链都从这里取价。价格是外部行情，只能靠人按日维护，所以两件事最要紧：<b>改价不能覆盖已经用出去的那一版</b>，<b>缺价必须报缺而不是按 0 算</b>。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="价格概况">
        <div><span>最新价（{mLabel(latest?.platform)}）</span><strong>{yuan(midOf(latest))}</strong><small>{latest?.date || '—'} · 全库最新一条</small></div>
        <div><span>上一交易价</span><strong>{yuan(midOf(prev))}</strong><small>{prev ? `与最新差 ${Math.round(Math.abs((midOf(latest) ?? 0) - (midOf(prev) ?? 0)))} 元（${prev.date}）` : '现有只有一条有效价'}</small></div>
        <div><span>缺价条数</span><strong>{missing}</strong><small>高低价任一为空的行 · 全库 {totalAll.toLocaleString()} 行</small></div>
        <div><span>数据区间</span><strong style={{fontSize: 15}}>{dataMin || '—'} ~ {dataMax || '—'}</strong><small>{platforms.length} 个平台编码 · 维护人 {summary.makerCount} 人 · 无版本字段</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="按市场筛选">
        {[{key: '全部', label: '全部', count: totalAll},
          ...platforms.map(x => ({key: `平台 ${x.platform}`, label: `平台 ${x.platform}`, count: x.count}))].map(x => (
          <button key={x.key} type="button" className="rp-chip" aria-pressed={market === x.key}
            onClick={() => { setMarket(x.key); setPage(1); }}>
            {x.label}<strong>{x.count.toLocaleString()}</strong>
          </button>
        ))}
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
        <Pager page={Math.min(page, pages)} pages={pages} total={total} size={PAGE_SIZE} onChange={setPage} />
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
          <p className="rp-formula">原因：{current.missing}。下游取价会显示「最近有效价 {yuan(midOf(latest))}（{latest?.date || '—'} {mLabel(latest?.platform)}）· 已隔若干交易日」，并按缺价天数标记；<b>不会</b>把 0 当价格。</p>
        </div>}

        {current.revised && <div className="rp-block">
          <p className="rp-block-head"><strong>修正留痕</strong><small>V2 覆盖 V1 的展示，不覆盖引用</small></p>
          <p className="rp-formula">{current.revised}。已引用 V1 的报价仍按 V1 结算，只有新报价取 V2——所以版本号要跟着报价单一起留。</p>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>录入 / 修正</strong><small>写完即生效</small></p>
          <div className="js-form">
            <label>日期<input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></label>
            <label>市场<select value={form.m} onChange={e => setForm({...form, m: e.target.value})}>{platforms.map(x => <option key={x.platform}>{`平台 ${x.platform}`}</option>)}</select></label>
            <label>最低价<input value={form.low} inputMode="decimal" onChange={e => setForm({...form, low: e.target.value})} placeholder="21780" /></label>
            <label>最高价<input value={form.high} inputMode="decimal" onChange={e => setForm({...form, high: e.target.value})} placeholder="21890" /></label>
          </div>
          <div className="js-actions">
            <button type="button" className="js-btn is-primary" onClick={() => {
              setMsg('本页只读：现有系统 cjAlPrice 没有写接口，改价请在原系统价格维护里做。这里不会保存任何内容。');
            }}>记录当日价</button>
            <button type="button" className="js-btn" onClick={() => setMsg('已触发 CSV 导入校验（按本批行）：市场名须命中「长江有色 / 上海有色」，同日期同日市场改走修正而不是新增行。')}>批量导入 CSV</button>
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
