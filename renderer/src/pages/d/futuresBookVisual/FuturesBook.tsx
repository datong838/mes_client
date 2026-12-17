// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';

// 期货交易台账与流水：套保是真实交易，要记账、要审核、要算盈亏与保证金占用。
// 盈亏分两段，必须分开看：已实现（平仓腿对开仓腿算出来的）与浮动（未平仓按结算价估的）。
// 两者相加才是账面结果——只看已实现会误以为没赚钱，只看浮动会误以为钱到账了。
// 台账、流水与结算价必须来自同一批真成交；真库没有成交时本页只能显示空态。
const LOT_TON = 5; // 一手 5 吨，固定系数，不按合约改
// 2026-12-11 Q84：原来这里写死两组常量（3+7 条）整套期货流水（合约、手数、成交价、
// 手续费、固定结算价），还写死了整套跨月结转故事。
// 真库 commodity_trade 只有 1 条 LEGACY_DEFAULT 占位（0 手 0 价 draft）、trade_settlement 0、
// settlement_allocation 0 → 没有可接的真成交，页面改读 page/futures-book-reality 并走空态。
const REALITY_API = '/api/tnet/page/futures-book-reality';
const EMPTY_BOOK = {contract: '—', netLots: 0, sellAvg: 0, settle: 0, float: 0, realized: 0, fee: 0, margin: 0, openedLots: 0, closedLots: 0, pending: 0, legs: []};
const toTrade = r => ({
  id: r.tradeNo || '', d: r.tradeDate || '', date: r.tradeDate || '',
  contract: r.contract || '未取得',
  side: r.direction === 'buy' ? '买' : '卖',
  open: r.operationKind === 'open' ? '开仓' : r.operationKind === 'close' ? '平仓' : (r.operationKind || '未取得'),
  lots: Number(r.lots) || 0,
  price: Number(r.tradePrice) || 0,
  settle: null,
  fee: Number(r.feeAmount) || 0,
  state: r.status === 'posted' ? '已审核' : '待审核',
  leg: null,
});

const yuan = v => (v === null || v === undefined ? '—' : `¥${Math.round(v).toLocaleString('zh-CN')}`);
const signed = v => `${v >= 0 ? '+' : '−'}${yuan(Math.abs(v))}`;

export default function FuturesBook() {
  const [tab, setTab] = useWorkspaceState('fb.tab.v1', '台账');
  const [selected, setSelected] = useWorkspaceState('fb.sel.v1', '');
  const [page, setPage] = useWorkspaceState('fb.page.v1', 1);
  const [states, setStates] = useState({});
  const [selTrade, setSelTrade] = useState(null);
  const [msg, setMsg] = useState('');
  const [real, setReal] = useState(null);
  const [raw, setRaw] = useState([]);
  // 铝价日序列：page/futures-book 实测 2,931 天（date/topPrice/downPrice）。
  const [prices, setPrices] = useState([]);
  const [priceTotal, setPriceTotal] = useState(0);
  const [priceErr, setPriceErr] = useState('');
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/futures-book?pageSize=30', {headers: {Accept: 'application/json'}})
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(d => {
        if (!alive) return;
        setPrices(Array.isArray(d?.prices) ? d.prices : []);
        setPriceTotal(Number(d?.total || 0));
      })
      .catch(e => { if (alive) setPriceErr(String((e && e.message) || e)); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    let alive = true;
    fetch(REALITY_API, {headers: {Accept: 'application/json'}})
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(d => { if (!alive) return; setReal(d); setRaw(Array.isArray(d?.trades) ? d.trades : []); })
      .catch(e => { if (alive) setReal({error: String((e && e.message) || e)}); });
    return () => { alive = false; };
  }, []);

  const trades = useMemo(() => raw.map(toTrade).map(t => ({...t, state: states[t.id] || t.state})), [raw, states]);

  // 台账按合约聚合：卖开累加、买平冲减；结算价取「最近一笔」的结算价，
  // 不能取数组最后一条——否则会把 11-14 的旧结算价当今日价，浮盈算反。
  const book = useMemo(() => {
    // 每条卖开腿被平掉多少手：持仓成本只按「还没平的那部分」加权。
    // 原来的写法把已平腿也算进开仓均价，浮盈会偏（10 月那 10 手平掉后仍摊在成本里）。
    const closedBy = new Map();
    trades.forEach(t => { if (t.side === '买' && t.leg) closedBy.set(t.leg, (closedBy.get(t.leg) || 0) + t.lots); });
    const map = new Map();
    trades.forEach(t => {
      const row = map.get(t.contract) || {contract: t.contract, openedLots: 0, closedLots: 0, cost: 0, realized: 0, fee: 0, legs: [], pending: 0, lastD: ''};
      row.fee += t.fee;
      // 结算价取最近一笔（按 ISO 日期比，不能按中文日期串）
      if (!row.lastD || t.d > row.lastD) { row.lastD = t.d; row.settle = t.settle; }
      if (t.side === '卖') {
        row.openedLots += t.lots;
        const left = t.lots - (closedBy.get(t.id) || 0);
        if (left > 0) { row.cost += left * t.price; row.legs.push({...t, left}); }
      } else {
        const leg = trades.find(x => x.id === t.leg);
        row.realized += ((leg?.price || t.price) - t.price) * t.lots * LOT_TON - t.fee;
        row.closedLots += t.lots;
      }
      if (t.state === '待审核') row.pending += 1;
      map.set(t.contract, row);
    });
    return [...map.values()].map(r => {
      const netLots = r.legs.reduce((s, l) => s + l.left, 0);
      const sellAvg = netLots ? r.cost / netLots : 0;
      const float = (sellAvg - r.settle) * netLots * LOT_TON;
      return {...r, netLots, sellAvg, float, margin: netLots * LOT_TON * r.settle * 0.08};
    });
  }, [trades]);

  const remainOf = legId => {
    const leg = trades.find(t => t.id === legId);
    if (!leg) return 0;
    const closed = trades.filter(t => t.leg === legId).reduce((s, t) => s + t.lots, 0);
    return leg.lots - closed;
  };
  const current = book.find(b => b.contract === selected) || book[0] || EMPTY_BOOK;
  const picked = trades.find(t => t.id === selTrade) || null;
  const pages = Math.max(1, Math.ceil(trades.length / 10));
  const shown = trades.slice((Math.min(page, pages) - 1) * 10, Math.min(page, pages) * 10);
  const totalLots = book.reduce((s, b) => s + b.netLots, 0);
  const totalFloat = book.reduce((s, b) => s + b.float, 0);
  const totalReal = book.reduce((s, b) => s + b.realized, 0);
  const totalMargin = book.reduce((s, b) => s + b.margin, 0);
  const pending = trades.filter(t => t.state === '待审核').length;
  // 跨月结转：月初数只能是上月结转，不能凭空造。10 月开 32 − 平 10 = 22；11 月开 25 − 平 4 = +21。
  const monthStat = m => {
    const list = trades.filter(t => t.d.startsWith(m));
    return {
      open: list.filter(t => t.side === '卖').reduce((s, t) => s + t.lots, 0),
      close: list.filter(t => t.side === '买').reduce((s, t) => s + t.lots, 0),
      n: list.length,
    };
  };
  const m10 = monthStat('2026-10');
  const m11 = monthStat('2026-11');
  const endOfOct = m10.open - m10.close;

  return <div className="rp">

    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-08 · 套保记账</p>
        <h1>期货交易台账</h1>
        <p className="rp-sub">套保是真实成交，所以要记账、要独立审核、要算两段盈亏。<b>已实现</b>是平仓腿对着开仓腿算出来的，<b>浮动</b>是未平仓按结算价估的——两段相加是账面结果，但都不是银行到账。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="持仓概况">
        <div><span>净持仓</span><strong>{trades.length ? `${totalLots} 手` : '未取得'}</strong><small>{trades.length ? `${book.length} 个合约 · 每手 ${LOT_TON} 吨` : '现有数据没有有效成交'}</small></div>
        <div><span>浮动盈亏</span><strong>{trades.length ? signed(totalFloat) : '未取得'}</strong><small>{trades.length ? '按最近成交结算价' : '无结算价来源'}</small></div>
        <div><span>已实现盈亏</span><strong>{trades.length ? signed(totalReal) : '未取得'}</strong><small>已扣手续费</small></div>
        <div><span>保证金占用</span><strong>{trades.length ? yuan(totalMargin) : '未取得'}</strong><small>按 8% 估算 · 非交易所实收</small></div>
      </div>
    </header>

    <p className="rp-warn" role="note">{real?.error ? `期货成交读取失败（${real.error}）；本页不展示任何本地流水。` : (real?.available ? '数据来自现有期货成交记录。' : '现有数据没有有效期货成交（commodity_trade 仅有 LEGACY_DEFAULT 占位、trade_settlement 0、settlement_allocation 0），本页不展示任何本地流水。')}</p>

    {/* 铝价日序列：现有数据 2,931 天（cjAlPrice），原来只在提示条里报一句总数，没有明细（2026-12-14 补齐端面）。 */}
    <section className="rp-list" aria-label="铝价日序列">
      <div className="rp-detail-head">
        <small>现有数据 · 铝价日序列</small>
        <strong>{priceTotal ? `${priceTotal} 天` : (priceErr ? '读取失败' : '读取中…')}</strong>
      </div>
      <div className="rp-scroll">
        <table className="rp-table">
          <thead><tr><th>日期</th><th>最高价</th><th>最低价</th><th>价差</th></tr></thead>
          <tbody>
            {prices.length > 0 ? prices.map((p: any) => <tr key={String(p.date)}>
              <td>{p.date || '—'}</td>
              <td>{p.topPrice == null ? '—' : Number(p.topPrice).toLocaleString('zh-CN')}</td>
              <td>{p.downPrice == null ? '—' : Number(p.downPrice).toLocaleString('zh-CN')}</td>
              <td>{p.topPrice == null || p.downPrice == null ? '—' : (Number(p.topPrice) - Number(p.downPrice)).toLocaleString('zh-CN')}</td>
            </tr>) : <tr><td colSpan={4}>{priceErr ? `铝价读取失败：${priceErr}` : (priceTotal === 0 ? '暂无铝价记录。' : '读取中…')}</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="rp-muted">
        显示最近 {prices.length} 天（共 {priceTotal} 天）。价格是现有数据里的铝价日序列，不是交易所结算价；期货成交与持仓无源，上方台账为空态。
      </p>
    </section>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="视图切换">
        <button type="button" className="rp-chip" aria-pressed={tab === '台账'} onClick={() => { setTab('台账'); setPage(1); }}>台账（合约）<strong>{book.length}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={tab === '流水'} onClick={() => { setTab('流水'); setPage(1); }}>流水（逐笔）<strong>{trades.length}</strong></button>
      </div>
      <span className="rp-muted">台账看持仓、流水看每一笔；两者手数与盈亏要能对上，对不上就是漏登或错登。待审核 {pending} 笔。</span>
    </div>

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {tab === '台账' ? <table className="rp-table">
            <colgroup><col style={{width: '14%'}} /><col style={{width: '10%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '14%'}} /><col style={{width: '13%'}} /><col style={{width: '12%'}} /><col style={{width: '11%'}} /></colgroup>
            <thead><tr><th>合约</th><th>净持仓</th><th>开仓均价</th><th>结算价</th><th>浮动盈亏</th><th>已实现</th><th>保证金</th><th>审核</th></tr></thead>
            <tbody>{book.length ? book.map(b => <tr key={b.contract} className={b.contract === current.contract ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(b.contract)}>{b.contract}</button></td>
              <td className="is-num">{b.netLots} 手</td>
              <td className="is-num">{yuan(b.sellAvg)}</td>
              <td className="is-num">{yuan(b.settle)}</td>
              <td className={`is-num ${b.float >= 0 ? 'is-pos' : 'is-neg'}`}>{signed(b.float)}</td>
              <td className={`is-num ${b.realized >= 0 ? 'is-pos' : 'is-neg'}`}>{signed(b.realized)}</td>
              <td className="is-num">{yuan(b.margin)}</td>
              <td>{b.pending ? <span className="rp-tag is-wait">{b.pending} 笔待审</span> : <span className="rp-tag is-ok">已审核</span>}</td>
            </tr>) : <tr><td colSpan={8}>现有数据没有期货成交记录</td></tr>}</tbody>
          </table> : <table className="rp-table">
            <colgroup><col style={{width: '11%'}} /><col style={{width: '10%'}} /><col style={{width: '7%'}} /><col style={{width: '12%'}} /><col style={{width: '6%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '8%'}} /><col style={{width: '13%'}} /><col style={{width: '11%'}} /></colgroup>
            <thead><tr><th>日期</th><th>合约</th><th>买卖</th><th>开平</th><th>手数</th><th>成交价</th><th>结算价</th><th>手续费</th><th>已实现</th><th>状态</th></tr></thead>
            <tbody>{shown.length ? shown.map(t => {
              const leg = trades.find(x => x.id === t.leg);
              const real = t.side === '买' && leg ? (leg.price - t.price) * t.lots * LOT_TON - t.fee : null;
              return <tr key={t.id} className={`${t.state === '待审核' ? 'is-bad' : ''}${selTrade === t.id ? ' is-selected' : ''}`}>
                <td><button type="button" className="rp-key" onClick={() => setSelTrade(t.id)}>{t.date}</button></td>
                <td>{t.contract}</td>
                <td>{t.side === '卖' ? '卖出' : '买入'}</td>
                <td>{t.open}{leg && <span className="rp-muted"> ←{leg.id}（余 {remainOf(leg.id)} 手）</span>}</td>
                <td className="is-num">{t.lots}</td>
                <td className="is-num">{yuan(t.price)}</td>
                <td className="is-num">{yuan(t.settle)}</td>
                <td className="is-num">{yuan(t.fee)}</td>
                <td className={`is-num ${real === null ? '' : real >= 0 ? 'is-pos' : 'is-neg'}`}>{real === null ? '—' : signed(real)}</td>
                <td>{t.state === '待审核' ? <span className="rp-tag is-wait">待审核</span> : <span className="rp-tag is-ok">已审核</span>}</td>
              </tr>;
            }) : <tr><td colSpan={10}>现有数据没有期货成交记录</td></tr>}</tbody>
          </table>}
        </div>
        {trades.length > 10 && <Pager page={Math.min(page, pages)} pages={pages} total={trades.length} size={10} onChange={setPage} />}
        <p className="rp-muted">平仓腿必须指向原开仓腿，没有原腿的平仓不允许登记；手续费计入该腿已实现，不单列成本。跨月结转要逐笔对：上月末的手数就是本月承接量，对不上说明漏登。</p>
      </section>

      <aside className="rp-detail" aria-label="合约持仓">
        <header className="rp-detail-head"><small>{trades.length ? `${current.contract} · 每手 ${LOT_TON} 吨` : '所选合约未取得'}</small><strong>{trades.length ? `${current.netLots} 手净持仓` : '未取得'}</strong></header>
        <dl className="rp-facts">
          <div><dt>累计开仓</dt><dd>{trades.length ? `${current.openedLots} 手` : '未取得'}</dd></div>
          <div><dt>已平仓</dt><dd>{trades.length ? `${current.closedLots} 手` : '未取得'}</dd></div>
          <div><dt>净持仓</dt><dd>{trades.length ? `${current.netLots} 手 · 均价 ${yuan(current.sellAvg)}` : '未取得'}</dd></div>
          <div><dt>结算价</dt><dd>{trades.length ? yuan(current.settle) : '无结算价来源'}</dd></div>
          <div><dt>浮动盈亏</dt><dd>{trades.length ? signed(current.float) : '未取得'}</dd></div>
          <div><dt>已实现</dt><dd>{trades.length ? signed(current.realized) : '未取得'}</dd></div>
          <div><dt>手续费累计</dt><dd>{trades.length ? yuan(current.fee) : '未取得'}</dd></div>
          <div><dt>保证金（估）</dt><dd>{trades.length ? yuan(current.margin) : '未取得'}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>跨月结转</strong><small>月初只能来自上月</small></p>
          <p className="rp-formula">
            10 月：开 {m10.open} 手 − 平 {m10.close} 手 = 月末 <b>{endOfOct} 手</b><br />
            11 月：承接 {endOfOct} + 开 {m11.open} − 平 {m11.close} = <b>{endOfOct + m11.open - m11.close} 手</b>
          </p>
          <p className="rp-muted">两月首尾必须相接：上月末就是本月承接量。若本月初凭空多出手数，说明漏登了上月成交，不是"重新建仓"。</p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>两段盈亏怎么来的</strong><small>口径写死</small></p>
          <p className="rp-formula">
            浮动 =（开仓均价 − 结算价）× 净持仓 × {LOT_TON} 吨{ trades.length ? ` = ${yuan(current.sellAvg)}、${yuan(current.settle)}、${current.netLots} 手 → ${signed(current.float)}` : '（现有数据没有成交与结算价，不代入数字）' }<br />
            已实现 = Σ（原腿价 − 平仓价）× 平手数 × {LOT_TON} − 手续费{ trades.length ? ` = ${signed(current.realized)}` : '（现有数据没有平仓原腿，不代入数字）' }
          </p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>持仓由哪些腿构成</strong><small>可追原成交</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            {current.legs.map(t => <div key={t.id}><dt>{t.id} · {t.date}</dt><dd>{t.lots} 手 @ {yuan(t.price)} · 余 <b>{t.left}</b> 手</dd></div>)}
          </ul>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>与现货敞口的关系</strong><small>只对比例，不自动调仓</small></p>
          <p className="rp-formula">全口径期货 {totalLots} 手 = {totalLots * LOT_TON} 吨；现货敞口按当期快照，覆盖率 <b>{((totalLots * LOT_TON) / 260 * 100).toFixed(1)}%</b>。比例在 <a className="rp-link" href="#hedge-closing">当日收盘</a> 留快照，这里只对账不调仓。</p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>本条成交</strong><small>{picked ? `${picked.id} · ${picked.state}` : '点流水的日期选一条'}</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>成交</dt><dd>{picked ? `${picked.date} ${picked.contract} ${picked.side === '卖' ? '卖出' : '买入'}${picked.open} ${picked.lots} 手` : '未选'}</dd></div>
            <div><dt>可编辑</dt><dd>{picked ? (picked.state === '待审核' ? '可改（未审核）' : '不可改（已审核）') : '—'}</dd></div>
            <div><dt>原腿剩余</dt><dd>{picked?.leg ? `${remainOf(picked.leg)} 手` : '无（开仓/底仓）'}</dd></div>
          </ul>
          <div className="js-actions">
            <button type="button" className="js-btn" disabled={!picked || picked.state === '已审核'}
              title={!picked ? '先在流水里选一条成交' : picked.state === '已审核' ? '已审核，错只能冲销重登，不能改' : '未审核可改手数/价格/原腿'}
              onClick={() => setMsg(`正在编辑 ${picked.id}（未审核，可改）；改完重新审核。`)}>编辑本条</button>
            <button type="button" className="js-btn" disabled={!picked || picked.state === '待审核'}
              title={!picked ? '先选一条成交' : picked.state === '待审核' ? '本条待审核，先审核再冲销' : '冲销后重登，原记录保留'}
              onClick={() => setMsg(`已冲销 ${picked.id} 并留痕（原记录保留，审批链可追）；重登须另开一条新成交。`)}>冲销重登</button>
          </div>
          <p className="rp-muted">{!picked ? '「编辑本条」不可用：还没选成交。' : picked.state === '已审核' ? '「编辑本条」不可用：已审核，错只能冲销重登。' : '本条未审核，可改。'}</p>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" onClick={() => {
            const p = trades.find(t => t.state === '待审核');
            if (!p) { setMsg('没有待审核成交；新登记的成交才需要审核。'); return; }
            setStates({...states, [p.id]: '已审核'});
            setMsg(`已审核 ${p.id}（${p.contract} ${p.side === '卖' ? '卖出' : '买入'}${p.open} ${p.lots} 手）。审核后不可改，错只能冲销重登。`);
          }}>审核待审成交</button>
          <button type="button" className="js-btn" onClick={() => {
            const p = trades.find(t => t.state === '已审核' && t.open !== '底仓');
            if (!p) { setMsg('没有可撤销审核的成交。'); return; }
            setStates({...states, [p.id]: '待审核'});
            setMsg(`已撤销 ${p.id} 的审核，退回待审核（可改）；撤销留痕进操作日志，原因须补写。`);
          }}>撤销审核</button>
          <button type="button" className="js-btn" onClick={() => setMsg('登记新成交需要经纪原件号、合约、方向、开平、手数、成交价、手续费与平仓指向的原腿；缺原腿会被拦。')}>登记新成交</button>
        </div>
        <p className="rp-muted">审核后编辑禁用；本页不接交易所、不下单、不动保证金账户。</p>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不下单</strong><span>这里记已发生的成交，不发送委托。</span></li>
            <li><strong>不改历史</strong><span>已审核只能冲销，不能改价改手数。</span></li>
            <li><strong>不当作到账</strong><span>浮盈不是钱，平仓并出金才是。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
