// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 材质统计：按合金看两件事——哪种料占产能、哪种料在拖成品率。
// 数据来源：GET /api/tnet/page/alloy-stats（合金牌号取自订单明细 clcz，产量=每批首日报工）
//   产量 ← rows[].outputT（吨）/ 支数 ← rows[].pieces / 占比 ← sharePct / 环比 ← momPct
//   成品率 ← yieldRate（老库无投入侧合金牌号，返回 null → 显示 —，不估算）
// 口径：同一批料在挤压/精切/抛光/包装多道工序各报一次，后端只计首日，否则放大约 7 倍。
const API = '/api/tnet/page/alloy-stats';

const n = v => (v === null || v === undefined ? null : Number(Number(v).toFixed(1)));

export default function MaterialStats() {
  const [selected, setSelected] = useWorkspaceState('ms.sel.v1', '');
  const [sort, setSort] = useWorkspaceState('ms.sort.v1', 'ton');
  const [data, setData] = useState({period: '', prevPeriod: '', rows: [], summary: null, note: ''});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(API)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { if (alive) setData(d || {}); })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const ROWS = useMemo(() => (data.rows || []).map(r => ({
    id: r.alloy,
    mat: r.alloy,
    ton: r.outputT,
    pcs: r.pieces,
    yield: r.yieldRate,
    last: r.prevOutputT,
    share: r.sharePct,
    mom: r.momPct,
    types: (r.types || []).map(t => [t.name, t.ton, t.pct]),
  })), [data]);

  const total = ROWS.reduce((s, r) => s + (r.ton || 0), 0);
  const rows = useMemo(() => [...ROWS].sort((a, b) => {
    if (sort === 'yield') {
      // 成品率无源（null）时排在最后，不参与比较
      const av = a.yield === null ? -Infinity : a.yield;
      const bv = b.yield === null ? -Infinity : b.yield;
      return bv - av;
    }
    if (sort === 'mom') return (b.mom === null ? -Infinity : b.mom) - (a.mom === null ? -Infinity : a.mom);
    return (b.ton || 0) - (a.ton || 0);
  }), [ROWS, sort]);
  const current = rows.find(r => r.id === selected) || rows[0] || null;

  // 加权成品率：所有材质都缺成品率时返回 null（不能拿 0 平均出个假数）
  const avgYield = ROWS.length && ROWS.every(r => r.yield === null)
    ? null
    : ROWS.reduce((s, r) => s + (r.ton || 0) * (r.yield || 0), 0) / (total || 1);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-06 · 产量结构</p>
        <h1>材质统计</h1>
        <p className="rp-sub">按合金看两件事：<b>哪种料占了产能</b>（吨与占比）、<b>哪种料在拖成品率</b>。占比决定排产优先级，成品率决定成本——两个数要一起看，只看总量看不出问题。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="材质概况">
        <div><span>总产量</span><strong>{loading ? '…' : `${n(data.summary?.totalT ?? total) ?? 0} 吨`}</strong><small>{data.period || '—'}</small></div>
        <div><span>材质数</span><strong>{loading ? '…' : ROWS.length}</strong><small>有报工的合金牌号</small></div>
        <div><span>加权成品率</span><strong>{avgYield === null ? '—' : `${(avgYield * 100).toFixed(2)}%`}</strong><small>{avgYield === null ? '缺投入侧，不可算' : '按吨加权，非算术平均'}</small></div>
        <div><span>最低成品率</span><strong>—</strong><small>缺投入侧，不可算</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <label className="rp-select">排序
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="ton">按产量</option><option value="yield">按成品率</option><option value="mom">按环比</option>
        </select>
      </label>
      <SendToStats page="材质统计" source="库存" label={(data.period || '本期') + ' · 按' + sort} />
      <span className="rp-muted">成品率低的材质即使占比小也要看：它拉的是整体成本，不是总量。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '16%'}} /><col style={{width: '16%'}} /><col style={{width: '15%'}} /><col style={{width: '14%'}} /><col style={{width: '16%'}} /><col style={{width: '23%'}} /></colgroup>
            <thead><tr><th>材质</th><th>产量（吨）</th><th>支数</th><th>占比</th><th>成品率</th><th>环比</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.id} className={current && r.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.mat}</button></td>
              <td className="is-num">{r.ton === null ? '—' : r.ton}</td>
              <td className="is-num">{r.pcs === null ? '—' : Number(r.pcs).toLocaleString()}</td>
              <td className="is-num">{r.share === null ? '—' : `${r.share}%`}</td>
              <td className="is-num">{r.yield === null ? '—' : `${(r.yield * 100).toFixed(1)}%`}</td>
              <td className={`is-num ${r.mom === null ? '' : r.mom > 0 ? 'is-pos' : 'is-neg'}`}>{r.mom === null ? '—' : `${r.mom > 0 ? '+' : ''}${r.mom}%`}</td>
            </tr>)}</tbody>
          </table>
          {!loading && !rows.length && <p className="empty-state">{err ? `取数失败：${err}` : `${data.period || '本期'}没有报工记录。`}</p>}
        </div>
        <p className="rp-muted">占比按吨算；支数与吨不可互加（不同定尺单支重不同）。产量口径 = 每批首日报工（同批多工序只计一次）。{data.note ? '' : ''}</p>
      </section>

      <aside className="rp-detail" aria-label="材质构成">
        {current ? <>
          <header className="rp-detail-head"><small>{data.period || '—'} · {current.share === null ? '—' : `${current.share}%`} 占比</small><strong>{current.mat}</strong></header>
          <dl className="rp-facts">
            <div><dt>产量</dt><dd>{current.ton === null ? '—' : `${current.ton} 吨`}</dd></div>
            <div><dt>支数</dt><dd>{current.pcs === null ? '—' : Number(current.pcs).toLocaleString()}</dd></div>
            <div><dt>成品率</dt><dd>{current.yield === null ? '—' : `${(current.yield * 100).toFixed(1)}%`}</dd></div>
            <div><dt>环比</dt><dd>{current.mom === null ? '—' : `${current.mom > 0 ? '+' : ''}${current.mom}%`}</dd></div>
            <div><dt>加权均值</dt><dd>{avgYield === null ? '—' : `${(avgYield * 100).toFixed(2)}%`}</dd></div>
          </dl>

          <div className="rp-block">
            <p className="rp-block-head"><strong>这个材质的构成</strong><small>按型材类别</small></p>
            {current.types.length
              ? <ul className="rp-facts" style={{border: 0, padding: 0}}>
                  {current.types.map(([t, v, pct]) => <div key={t}><dt>{t}</dt><dd>{v} 吨 · {pct === null ? '—' : `${pct}%`}</dd></div>)}
                </ul>
              : <p className="rp-muted">该材质的型材档案没有类别登记（wlmz.t_wllb / wllb 皆空）。</p>}
          </div>

          <div className="rp-block">
            <p className="rp-block-head"><strong>怎么读</strong><small>两个方向</small></p>
            <p className="rp-formula">
              占 {current.share === null ? '—' : `${current.share}%`} 的产能，成品率
              {current.yield === null
                ? ' 算不出来：老库领料按材料码记录，材料档没有合金牌号，投入侧无法按合金归集。'
                : ` ${(current.yield * 100).toFixed(1)}%（均值 ${(avgYield * 100).toFixed(2)}%）。`}
            </p>
          </div>

          <details className="rp-fold" open>
            <summary>为什么加权而不是算术平均</summary>
            <ul>
              <li><strong>吨位不同</strong><span>18 吨与 268 吨直接平均，会被小批量拉偏。</span></li>
              <li><strong>口径一致</strong><span>与成本页的成品率同源，避免两页两个数。</span></li>
              <li><strong>看环比</strong><span>产量降但成品率升，可能是主动减少低效料。</span></li>
            </ul>
          </details>
          <details className="rp-fold">
            <summary>这页不能干什么</summary>
            <ul>
              <li><strong>不改产量</strong><span>产量来自报工，只读。</span></li>
              <li><strong>不做成本</strong><span>金额与单位成本在成本页。</span></li>
              <li><strong>不跨期间相加</strong><span>一期一表，跨期对比看环比列。</span></li>
            </ul>
          </details>
        </> : <div className="rp-detail"><p className="empty-state">{loading ? '加载中…' : '没有可展示的材质。'}</p></div>}
      </aside>
    </div>
  </div>;
}
