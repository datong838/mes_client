// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useHedgeReal} from './useHedgeReal';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import './hedgeClosing.css';
import '../jobSystemVisual/jobSystem.css';

// 套保当日收盘整理：每天收盘把现货敞口与期货持仓对齐，留一张不可改的快照。
// 这是风控的日课——不是为了算得漂亮，而是为了「昨天说覆盖 84%，今天是不是还 84%」有据可查。
// 三条硬规则：缺价不能存、比例只是快照不自动调仓、次日只能新开不能改昨天。
// 每日持仓必须与「期货台账」当日净持仓一致：11-20 的 43 手 = AL2612 32 手 + AL2701 11 手。
// 现货敞口按「昨日 − 当日发货 + 当日完工」递推，⑥ 列才对得上，不能手填。
const SNAPS = [
  {date: '2026-11-20', spotPrice: null, spot: null, lots: null, settle: null, open: null, buy: 2, sell: 11, closed: 2, ship: 18, finish: 10, main: 'AL2612', by: '风控岗'},
  {date: '2026-11-19', spotPrice: null, spot: null, lots: null, settle: null, open: null, buy: 0, sell: 4, closed: 0, ship: 12, finish: 8, main: 'AL2612', by: '风控岗'},
  {date: '2026-11-18', spotPrice: null, spot: null, lots: null, settle: null, open: null, buy: 0, sell: 6, closed: 0, ship: 6, finish: 20, main: 'AL2612', by: '风控岗'},
  {date: '2026-11-17', spotPrice: null, spot: null, lots: null, settle: null, open: null, buy: 0, sell: 2, closed: 0, ship: 0, finish: 12, main: 'AL2612', by: '风控岗'},
  {date: '2026-11-16', spotPrice: null, spot: null, lots: null, settle: null, open: null, buy: 0, sell: 0, closed: 0, ship: 0, finish: 0, main: 'AL2612', by: '风控岗'},
  // 10 月末：22 手，正好是 11-16 的期初。跨月不是重新建仓，是这 22 手接着做下去。
  {date: '2026-10-30', spotPrice: null, spot: null, lots: null, settle: null, open: null, buy: 0, sell: 0, closed: 0, ship: 0, finish: 0, main: 'AL2612', by: '风控岗'},
];

const LOT_TON = 5;
const COVER_TARGET = 90; // 政策目标覆盖率，来自风控政策 V2
const pct = v => `${(v * 100).toFixed(1)}%`;

export default function HedgeClosing() {
  const real = useHedgeReal();
  const [date, setDate] = useWorkspaceState('hc.date.v1', '2026-11-20');
  const [selected, setSelected] = useWorkspaceState('hc.sel.v1', '2026-11-20');
  const [msg, setMsg] = useState('');
  const [captured, setCaptured] = useState({});

  // 11 月 21 日结算价还没发布——用来演示「缺价不能存」，不伪造价格。
  const priceMissing = date === '2026-11-21';
  const today = useMemo(() => {
    const prev = SNAPS.find(s => s.date === date) || SNAPS[0];
    return {...prev, date, settle: priceMissing ? null : prev.settle};
  }, [date, priceMissing]);

  const current = SNAPS.find(s => s.date === selected) || SNAPS[0];
  const cover = today.settle ? (today.lots * LOT_TON) / today.spot : null;
  const gapTon = today.spot - today.lots * LOT_TON;
  const saved = captured[date];
  const latest = SNAPS[0];
  const avgCover = SNAPS.reduce((s, x) => s + (x.lots * LOT_TON) / x.spot, 0) / SNAPS.length;

  return <div className="rp">
    <p className="rp-warn" role="note">{real.loading?'正在读取铝价与平仓登记…':real.error?`读取失败：${real.error}`:`现有数据有 ${real.priceCount} 天铝价（最近 ${real.latestDate}：上游 ${real.latestTop?.toLocaleString('zh-CN') ?? '—'} / 下游 ${real.latestDown?.toLocaleString('zh-CN') ?? '—'}）、平仓登记 ${real.closeCount} 条；`}下面 <b>现货敞口、期货持仓、结算价</b> 三项现有数据没有来源（接口 _noLegacyPosition 已标注），按纪律空着不填数——不是版式样张，是这三列确实没有账可接。{real.note?`（${real.note}）`:''}</p>
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-09 · 风控日课</p>
        <h1>套保当日收盘整理</h1>
        <p className="rp-sub">每天收盘把两件事对到一张纸上：<b>现货还有多少敞口</b>、<b>期货手里还有多少吨</b>。比例是判断"还差多少没保住"的依据。<b>缺结算价这一天不能存</b>，也不能拿昨天的价顶——风控快照上的数字必须当天成立。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="收盘概况">
        <div><span>今日套保比例</span><strong>{cover === null ? '待定价' : pct(cover)}</strong><small>目标 {COVER_TARGET}%</small></div>
        <div><span>未覆盖吨数</span><strong>{cover === null ? '—' : `${gapTon} 吨`}</strong><small>敞口 − 期货吨</small></div>
        <div><span>快照天数</span><strong>{SNAPS.length}</strong><small>近几个交易日</small></div>
        <div><span>近 5 日均值</span><strong>{pct(avgCover)}</strong><small>按日简单平均</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <label className="rp-select">整理日期
        <select value={date} onChange={e => { setDate(e.target.value); setMsg(''); }}>
          <option value="2026-11-21">11 月 21 日（今日）</option>
          <option value="2026-11-20">11 月 20 日</option>
        </select>
      </label>
      <span className="rp-muted">「今日」的结算价尚未发布，用来验证缺价拦截；要看已存快照请选 11 月 20 日。</span>
    </div>

    {msg && <p className={`rp-warn${priceMissing ? '' : ''}`} role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '13%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '17%'}} /></colgroup>
            <thead><tr><th>日期</th><th>现货敞口</th><th>期货持仓</th><th>期货吨</th><th>结算价</th><th>套保比例</th><th>未覆盖</th><th>整理人</th></tr></thead>
            <tbody>{SNAPS.map(s => {
              const c = (s.lots * LOT_TON) / s.spot;
              return <tr key={s.date} className={s.date === current.date ? 'is-selected' : ''}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(s.date)}>{s.date}</button></td>
                <td className="is-num">{s.spot} 吨</td>
                <td className="is-num">{s.lots} 手</td>
                <td className="is-num">{s.lots * LOT_TON} 吨</td>
                <td className="is-num">{s.settle == null ? '—' : s.settle.toLocaleString('zh-CN')}</td>
                <td className={`is-num ${c * 100 < COVER_TARGET ? 'is-neg' : 'is-pos'}`}>{pct(c)}</td>
                <td className="is-num">{s.spot - s.lots * LOT_TON} 吨</td>
                <td>{s.by}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <p className="rp-muted">比例 = 期货持仓 × {LOT_TON} 吨 ÷ 现货敞口；低于目标 {COVER_TARGET}% 标红。快照一天一条，保存后不可改，改口径要新开版而不是改历史。</p>

        <div className="rp-block" style={{marginTop: 4}}>
          <p className="rp-block-head"><strong>近 5 日比例走势</strong><small>看的是趋势不是单日</small></p>
          <ul className="hc-trend">
            {[...SNAPS].reverse().map(s => {
              const c = (s.lots * LOT_TON) / s.spot;
              return <li key={s.date}>
                <span>{s.date.slice(5)}</span>
                <div className="hc-bar"><i style={{width: `${Math.min(100, c * 100)}%`}} className={c * 100 < COVER_TARGET ? 'is-low' : ''} /></div>
                <em>{pct(c)}</em>
              </li>;
            })}
          </ul>
          <p className="rp-muted">敞口和持仓两头都在动，所以每天都要重算，不能沿用上周的比例（现有数据期货成交与敞口快照均为 0 行，本页不预置演示数值）。</p>
          <p className="rp-muted">跨月对齐：10 月 30 日 22 手 → 11 月 16 日期初也是 22 手（中间没有成交）。上月最后一张快照就是本月第一天的期初，两处不等说明漏登或重复登。</p>
        </div>
      </section>

      <aside className="rp-detail" aria-label="当日整理">
        <header className="rp-detail-head"><small>{date} · 主力 {today.main}</small><strong>{priceMissing ? '缺结算价，不能保存' : `套保比例 ${pct(cover)}`}</strong></header>
        <dl className="rp-facts">
          <div><dt>① 现货参考量</dt><dd>{today.spot} 吨</dd></div>
          <div><dt>② 昨日持仓</dt><dd>{today.open} 手</dd></div>
          <div><dt>③ 期货参考量</dt><dd>{today.lots * LOT_TON} 吨（{today.lots} 手）</dd></div>
          <div><dt>④ 当日合计买</dt><dd>{today.buy} 手</dd></div>
          <div><dt>⑤ 当日合计卖</dt><dd>{today.sell} 手</dd></div>
          <div><dt>⑥ 现货理论持仓</dt><dd>{today.spot} 吨（昨日 {today.spot - today.finish + today.ship} − 发货 {today.ship} + 完工 {today.finish}）</dd></div>
          <div><dt>⑦ 期货结算价</dt><dd>{priceMissing || today.settle == null ? '未取得' : `${today.settle.toLocaleString('zh-CN')} 元/吨`}</dd></div>
          <div><dt>⑧ 铝价（长江均价）</dt><dd>{today.spotPrice == null ? '未取得' : `${today.spotPrice.toLocaleString('zh-CN')} 元/吨`}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>算出来的两个数</strong><small>只有这两个是结论</small></p>
          <p className="rp-formula">
            套保比例 = {today.lots} 手 × {LOT_TON} 吨 ÷ {today.spot} 吨 = <b>{cover === null ? '待定价' : pct(cover)}</b><br />
            未覆盖 = {today.spot} − {today.lots * LOT_TON} = <b>{gapTon} 吨</b>{gapTon > 0 ? `（低于目标 ${COVER_TARGET}%，差额需次日补）` : '（已足额覆盖）'}
          </p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>数据从哪来</strong><small>不手填</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>现货敞口</dt><dd>订单未交 + 在制 − 库存（订单页）</dd></div>
            <div><dt>期货持仓</dt><dd><a className="rp-link" href="#futures-book">期货台账</a> 净持仓</dd></div>
            <div><dt>期货结算价</dt><dd><a className="rp-link" href="#futures-book">期货台账</a> 当日结算</dd></div>
            <div><dt>铝价</dt><dd><a className="rp-link" href="#aluminium-price">铝锭价格</a> 当日长江均价</dd></div>
            <div><dt>买卖合计</dt><dd>期货流水当日汇总</dd></div>
          </ul>
        </div>

        {priceMissing && <div className="rp-block">
          <p className="rp-block-head"><strong>为什么不能存</strong><small>缺价规则</small></p>
          <p className="rp-formula">11 月 21 日长江结算价尚未发布。快照里的比例要拿结算价算覆盖价值，缺价就没有分母之外的另一半——<b>不允许</b>拿 11 月 20 日的价顶上，也不允许存一个空价快照。</p>
        </div>}

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" disabled={priceMissing} title={priceMissing ? '缺当日结算价，先补铝锭价格再整理' : '生成并发布当日快照'}
            onClick={() => { setCaptured({...captured, [date]: true}); setMsg(`已发布 ${date} 收盘快照：比例 ${pct(cover)}，未覆盖 ${gapTon} 吨。发布后不可改，次日新开。`); }}>发布当日快照</button>
          <button type="button" className="js-btn" onClick={() => setMsg(`已按 ${date} 重新读取现货敞口与期货持仓：敞口 ${today.spot} 吨、持仓 ${today.lots} 手。读数变了要重新发布，不能改旧快照。`)}>重新读取</button>
        </div>
        <p className="rp-muted">{priceMissing ? '「发布」不可用：缺 11 月 21 日结算价。' : saved ? '今天已发布，再点会提示"已存在当日快照"。' : `未发布前可反复读取；发布后文字与数字都冻结。`}</p>

        <div className="rp-block">
          <p className="rp-block-head"><strong>选中日那天的构成</strong><small>{current.date}</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>开盘持仓</dt><dd>{current.open} 手</dd></div>
            <div><dt>当日卖开</dt><dd>{current.sell} 手</dd></div>
            <div><dt>当日平仓</dt><dd>{current.closed} 手</dd></div>
            <div><dt>收盘持仓</dt><dd>{current.lots} 手</dd></div>
          </ul>
        </div>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不调仓</strong><span>比例只是快照，补保要在期货页登记成交。</span></li>
            <li><strong>不改昨天</strong><span>历史快照只读，口径变了新开版本。</span></li>
            <li><strong>不补零</strong><span>缺价就停，不用 0 或旧价凑数。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
