// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
// 2026-12-22 链入口样式（全站 .doc-chain-links 范式）——本页无独立 css 文件，懒建一份同款（与 orderTransfer.css 的 .ot-chain-links 同参）：
// 不写进共享 reportPage.css，避免影响其余 10 个消费页；模块级不能碰 document（node 环境导入会炸），移到 useEffect 内惰性创建。
const CHAIN_CSS = '.rp-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 6px;font-size:11.5px}.rp-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}.rp-chain-links a:hover{text-decoration:underline}';
import SendToStats from '../../../components/visualShared/SendToStats';

// 现货平衡（当日）：铝棒一天的供需账。
//   可用 = 库存 + 在途到货 + 在外（委外可回） − 未产订单需棒
//   缺口 = 可用 − 安全库存    负值就是明天要补的量
// 这一页是采购与计划每天盯的那张表，四舍五入到 0.1 吨即可，不追分。
// 数据来源：GET /api/tnet/spot-balance（真实库存 + 派生在途）
//   材质 ← khddnr.clcz（合金牌号）；库存 ← 库存余额；在途 ← 采购 cgsl−shsl（已下未到）
//   在外/未产需棒/安全库存：当前无可靠口径 → null → 页面显示 —，不填 0
//   可用 = 库存 + 在途 + 在外 − 需棒：任一项为 null 则整体为 null（缺项不补零）
const API = '/api/tnet/spot-balance';

export default function SpotBalance() {
  const [onlyGap, setOnlyGap] = useWorkspaceState('sb.onlygap.v1', false);
  const [selected, setSelected] = useWorkspaceState('sb.sel.v1', '');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CHAIN_CSS;
    document.head.append(el);
    return () => el.remove();
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?pageSize=200`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        if (!alive) return;
        setData((d.items || []).map(x => ({
          id: x.symbol,
          mat: x.material || x.symbol || '—',
          symbol: x.symbol,
          // 吨：结存与在途原值是 kg，统一换算成吨并保留 1 位（原设计口径 0.1 吨）
          stock: x.available === null || x.available === undefined ? null : Number((Number(x.available) / 1000).toFixed(1)),
          intransit: x.inTransit === null || x.inTransit === undefined ? null : Number((Number(x.inTransit) / 1000).toFixed(1)),
          outside: x.outsourced === null || x.outsourced === undefined ? null : Number(x.outsourced),
          need: x.pendingBars === null || x.pendingBars === undefined ? null : Number(x.pendingBars),
          safety: x.safetyStock === null || x.safetyStock === undefined ? null : Number(x.safetyStock),
        })));
      })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 可用与缺口：任一分项缺源就不算（不把 null 当 0）
  const rows = useMemo(() => data.map(r => {
    const parts = [r.stock, r.intransit, r.outside, r.need];
    const available = parts.every(v => v !== null)
      ? Number((r.stock + r.intransit + r.outside - r.need).toFixed(1)) : null;
    const gap = available !== null && r.safety !== null
      ? Number((available - r.safety).toFixed(1)) : null;
    return {...r, available, gap};
  }), [data]);
  const filtered = onlyGap ? rows.filter(r => r.gap !== null && r.gap < 0) : rows;
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0] || null;

  const sumIfAll = (key) => (rows.length && rows.every(r => r[key] !== null)
    ? Number(rows.reduce((s, r) => s + r[key], 0).toFixed(1)) : null);
  const total = {
    stock: sumIfAll('stock'),
    intransit: sumIfAll('intransit'),
    need: sumIfAll('need'),
    gap: sumIfAll('gap'),
  };
  const gaps = rows.filter(r => r.gap !== null && r.gap < 0);
  const fmt = (v) => (v === null || v === undefined ? '—' : v);

  return <div className="rp">
    {/* 2026-12-22 G-WH-2 拍板归计划链（PLN-01 需求齐套段）：补页内前后环节入口（全站 .doc-chain-links 范式）。
        上游=未产订单余量（PLN-04 同族数据源，需棒量的来源）；下游=采购需求与报价（BUY-01，缺口为负→明天要补的采购量）。
        页内四条数据线链接（库存/在途/委外/未产余量）是取数来源口径，保留原样，不与此链入口重复。 */}
    <div className="doc-chain-links rp-chain-links"><a href="#/page/unstarted-demand">← 上一环节：未产订单余量</a><a href="#/page/procurement">下一环节：采购需求与报价 →</a></div>
    <header className="rp-head">
      <div>
        <p className="eyebrow">PL-06 · 每日供需</p>
        <h1>现货平衡（当日）</h1>
        <p className="rp-sub">铝棒一天的供需账：<b>可用 = 库存 + 在途 + 在外（委外可回） − 未产订单需棒</b>，再减安全库存才是缺口。缺口为负，就是明天要补的量。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="当日平衡">
        <div><span>库存合计</span><strong>{fmt(total.stock)} 吨</strong><small>{rows.length} 个品种有结存</small></div>
        <div><span>在途到货</span><strong>{fmt(total.intransit)} 吨</strong><small>{rows.filter(r => r.intransit > 0).length} 个品种有在途</small></div>
        <div><span>未产需棒</span><strong>{fmt(total.need)} 吨</strong><small>{total.need === null ? '缺单支重，暂不可算' : '来自未产订单余量'}</small></div>
        <div><span>净余量</span><strong className={total.gap !== null && total.gap < 0 ? 'is-neg' : 'is-pos'}>{total.gap === null ? '—' : `${total.gap > 0 ? '+' : ''}${total.gap}`} 吨</strong><small>{total.gap === null ? '缺在外/需棒/安全库存' : gaps.length ? `缺口材质：${gaps.map(r => r.mat).join('、')}` : '无缺口品种，均高于安全库存'}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="筛选口径">
        <button type="button" className="rp-chip" aria-pressed={onlyGap} onClick={() => setOnlyGap(true)}>只看缺口<strong>{gaps.length}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={!onlyGap} onClick={() => setOnlyGap(false)}>全部<strong>{rows.length}</strong></button>
      </div>
      <SendToStats page="现货平衡" source="库存" label={onlyGap ? "只看缺口" : "全部品种"} />
      <span className="rp-muted">口径：0.1 吨；在途按采购确认的到货日计，未确认的不算；在外只算可回的量。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /><col style={{width: '12%'}} /><col style={{width: '10%'}} /><col style={{width: '12%'}} /></colgroup>
            <thead><tr><th>材质</th><th>库存</th><th>在途</th><th>在外</th><th>未产需棒</th><th>可用</th><th>安全</th><th>缺口</th></tr></thead>
            <tbody>
              {filtered.map(r => <tr key={r.id} className={`${current && r.id === current.id ? 'is-selected' : ''}${r.gap !== null && r.gap < 0 ? ' is-bad' : ''}`}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.mat}</button></td>
                <td className="is-num">{fmt(r.stock)}</td>
                <td className="is-num">{fmt(r.intransit)}</td>
                <td className="is-num">{fmt(r.outside)}</td>
                <td className="is-num">{fmt(r.need)}</td>
                <td className="is-num">{fmt(r.available)}</td>
                <td className="is-num">{fmt(r.safety)}</td>
                <td className={`is-num ${r.gap !== null && r.gap < 0 ? 'is-neg' : 'is-pos'}`}>{r.gap === null ? '—' : `${r.gap > 0 ? '+' : ''}${r.gap}`}</td>
              </tr>)}
              <tr>
                <td><strong>合计</strong></td><td className="is-num">{fmt(total.stock)}</td><td className="is-num">{fmt(total.intransit)}</td>
                <td className="is-num">{sumIfAll('outside')}</td><td className="is-num">{fmt(total.need)}</td>
                <td className="is-num">{sumIfAll('available')}</td>
                <td className="is-num">{sumIfAll('safety')}</td>
                <td className={`is-num ${total.gap !== null && total.gap < 0 ? 'is-neg' : 'is-pos'}`}>{total.gap === null ? '—' : `${total.gap > 0 ? '+' : ''}${total.gap}`}</td>
              </tr>
            </tbody>
          </table>
          {loading && <p className="empty-state">正在读取结存与在途…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !filtered.length && (
            onlyGap && rows.length > 0
              ? <p className="empty-state">当前只看缺口；另有 {rows.length} 个品种因缺在外/需棒/安全库存无法算出缺口——点上方「全部」查看。</p>
              : <p className="empty-state">今天没有缺口品种。</p>
          )}
        </div>
        <p className="rp-muted">合计只在全部分项都有值时才相加；当前在外/未产需棒/安全库存尚无可靠口径，因此可用与缺口显示「—」，不补零。</p>
      </section>

      <aside className="rp-detail" aria-label="材质平衡">
        {!current && <p className="rp-muted">未选中品种。</p>}
        {current && <>
        <header className="rp-detail-head"><small>{current.symbol} · 当日</small><strong>{current.mat}</strong></header>
        <dl className="rp-facts">
          <div><dt>库存</dt><dd>{fmt(current.stock)} 吨</dd></div>
          <div><dt>在途到货</dt><dd>{fmt(current.intransit)} 吨</dd></div>
          <div><dt>在外（可回）</dt><dd>{fmt(current.outside)} 吨</dd></div>
          <div><dt>未产需棒</dt><dd>{fmt(current.need)} 吨</dd></div>
          <div><dt>可用</dt><dd>{fmt(current.available)} 吨</dd></div>
          <div><dt>安全库存</dt><dd>{fmt(current.safety)} 吨</dd></div>
          <div><dt>缺口</dt><dd>{current.gap === null ? '—' : `${current.gap > 0 ? '+' : ''}${current.gap}`} 吨</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>怎么算的</strong><small>两步</small></p>
          {current.available === null
            ? <p className="rp-formula">在外、未产需棒与安全库存当前尚无可靠口径，可用与缺口都不计算——不把缺失项当 0。</p>
            : <p className="rp-formula">
                可用 = {fmt(current.stock)} + {fmt(current.intransit)} + {fmt(current.outside)} − {fmt(current.need)} = <b>{fmt(current.available)} 吨</b><br />
                缺口 = {fmt(current.available)} − {fmt(current.safety)} = <b>{fmt(current.gap)} 吨</b>
              </p>}
        </div>

        {current.gap === null
          ? <p className="rp-muted">缺口暂不可算：需先补齐在外/未产需棒/安全库存三项口径。</p>
          : current.gap < 0
            ? <p className="rp-warn"><Warning size={15} />{current.mat} 缺口 {-current.gap} 吨：先看到货能否提前，再补采购；不要用别的材质顶（合金不同，客户不认）。</p>
            : <p className="rp-muted">高于安全库存 {current.gap} 吨，今日不用补；若在途到货延期，缺口会重新出现。</p>}

        {current.note && <p className="rp-formula">{current.note}</p>}

        <details className="rp-fold" open>
          <summary>四个数分别从哪来</summary>
          <ul>
            <li><strong>库存</strong><span>库存余额投影，按材质汇总（含在制仓的棒料）。<a className="rp-link" href="#inventory">去看库存</a></span></li>
            <li><strong>在途</strong><span>采购订单已确认、未到货的量。<a className="rp-link" href="#procurement">去看采购单</a></span></li>
            <li><strong>在外</strong><span>委外发出、按合同可回的量；不能回的不算。<a className="rp-link" href="#subcontracting">去看委外</a></span></li>
            <li><strong>未产需棒</strong><span>来自未产订单余量，已按成品率折成棒量。<a className="rp-link" href="#unstarted-demand">去看未产余量</a></span></li>
          </ul>
        </details>
        <details className="rp-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不下采购单</strong><span>只给缺口，采购申请另办。</span></li>
            <li><strong>不改库存</strong><span>只读；到货要收货入库才变。</span></li>
            <li><strong>不跨材质替代</strong><span>合金不同不能互顶，页面不提供这种算法。</span></li>
          </ul>
        </details>
        </>}
      </aside>
    </div>
  </div>;
}
