// @ts-nocheck — 视觉稿移植（九十四节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 材质统计：按合金看两件事——哪种料占产能、哪种料在拖成品率。
// 占比决定排产优先级，成品率决定成本；只看总量看不出问题。
// 数据必须与「产品流转平衡表」同期间同口径：本月产出合计 216.3 吨，
// 否则两页各说一个数，看的人第一句就会问「到底产了多少」。
const ROWS = [
  {id: 'S1', mat: '6063', ton: 87.6, pcs: 36141, yield: 0.860, last: 86.9, types: [['幕墙料', 7.2], ['门窗料', 5.8], ['工业型材', 3.0]]},
  {id: 'S2', mat: '6061', ton: 56.4, pcs: 23708, yield: 0.858, last: 54.8, types: [['幕墙料', 3.6], ['工业型材', 6.7]]},
  {id: 'S3', mat: '6005', ton: 42.2, pcs: 15332, yield: 0.856, last: 44.9, types: [['门窗料', 4.9], ['工业型材', 2.8]]},
  {id: 'S4', mat: '6060', ton: 19.1, pcs: 7995, yield: 0.833, last: 17.5, types: [['装饰料', 3.5]]},
  {id: 'S5', mat: '7005', ton: 11.0, pcs: 3997, yield: 0.833, last: 12.0, types: [['工业型材', 2.0]]},
];

const n = v => Number(v.toFixed(1));

export default function MaterialStats() {
  const [selected, setSelected] = useWorkspaceState('ms.sel.v1', 'S1');
  const [sort, setSort] = useWorkspaceState('ms.sort.v1', 'ton');

  const total = n(ROWS.reduce((s, r) => s + r.ton, 0));
  const rows = [...ROWS]
    .map(r => ({...r, share: n(r.ton / total * 100), mom: n((r.ton - r.last) / r.last * 100)}))
    .sort((a, b) => (sort === 'ton' ? b.ton - a.ton : sort === 'yield' ? b.yield - a.yield : b.mom - a.mom));
  const current = rows.find(r => r.id === selected) || rows[0];
  const avgYield = ROWS.reduce((s, r) => s + r.ton * r.yield, 0) / total;
  const worst = ROWS.reduce((a, b) => (a.yield < b.yield ? a : b));

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-06 · 产量结构</p>
        <h1>材质统计</h1>
        <p className="rp-sub">按合金看两件事：<b>哪种料占了产能</b>（吨与占比）、<b>哪种料在拖成品率</b>。占比决定排产优先级，成品率决定成本——两个数要一起看，只看总量看不出问题。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="材质概况">
        <div><span>总产量</span><strong>{total} 吨</strong><small>2026-11</small></div>
        <div><span>材质数</span><strong>{ROWS.length}</strong><small>与流转平衡表同口径</small></div>
        <div><span>加权成品率</span><strong>{(avgYield * 100).toFixed(2)}%</strong><small>按吨加权，非算术平均</small></div>
        <div><span>最低成品率</span><strong>{worst.yield.toFixed(3)}</strong><small>{worst.mat}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <label className="rp-select">排序
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="ton">按产量</option><option value="yield">按成品率</option><option value="mom">按环比</option>
        </select>
      </label>
      <SendToStats page="材质统计" source="库存" label={"2026-11 · 按" + sort} />
      <span className="rp-muted">成品率低的材质即使占比小也要看：它拉的是整体成本，不是总量。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '16%'}} /><col style={{width: '16%'}} /><col style={{width: '15%'}} /><col style={{width: '14%'}} /><col style={{width: '16%'}} /><col style={{width: '23%'}} /></colgroup>
            <thead><tr><th>材质</th><th>产量（吨）</th><th>支数</th><th>占比</th><th>成品率</th><th>环比</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.id} className={r.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.mat}</button></td>
              <td className="is-num">{r.ton}</td>
              <td className="is-num">{r.pcs.toLocaleString()}</td>
              <td className="is-num">{r.share}%</td>
              <td className={`is-num ${r.yield < avgYield - 0.02 ? 'is-neg' : ''}`}>{(r.yield * 100).toFixed(1)}%</td>
              <td className={`is-num ${r.mom > 0 ? 'is-pos' : 'is-neg'}`}>{r.mom > 0 ? '+' : ''}{r.mom}%</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p className="rp-muted">占比按吨算；支数与吨不可互加（不同定尺单支重不同）。成品率低于加权均值 2 个百分点的标红。</p>
      </section>

      <aside className="rp-detail" aria-label="材质构成">
        <header className="rp-detail-head"><small>2026-11 · {current.share}% 占比</small><strong>{current.mat}</strong></header>
        <dl className="rp-facts">
          <div><dt>产量</dt><dd>{current.ton} 吨</dd></div>
          <div><dt>支数</dt><dd>{current.pcs.toLocaleString()}</dd></div>
          <div><dt>成品率</dt><dd>{(current.yield * 100).toFixed(1)}%</dd></div>
          <div><dt>环比</dt><dd>{current.mom > 0 ? '+' : ''}{current.mom}%</dd></div>
          <div><dt>加权均值</dt><dd>{(avgYield * 100).toFixed(2)}%</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>这个材质的构成</strong><small>按产品类型</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            {current.types.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v} 吨 · {n(v / current.ton * 100)}%</dd></div>)}
          </ul>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>怎么读</strong><small>两个方向</small></p>
          <p className="rp-formula">
            占 {current.share}% 的产能，成品率 {(current.yield * 100).toFixed(1)}%（均值 {(avgYield * 100).toFixed(2)}%）。
            {current.yield < avgYield ? '低于均值：先查这一个材质的工艺与报废，而不是全厂抓。' : '不低于均值：可作为其他材质对标对象。'}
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
      </aside>
    </div>
  </div>;
}
