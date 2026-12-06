// @ts-nocheck — 视觉稿移植（九十二节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import './costMonthly.css';

// 成本月度汇总：把「工单 / 材料原子」口径的成本页按月合计一次，只为回答三个问题——
// 这个月每吨成本多少、钱花在哪一项、和消耗页/流转页的数对不对得上。
// 与 #costing（FIN-05）的关系必须写在页面上：那边是按工单算的、可冻结可发布；
// 这边只是它的月度视图，不能反过来改工单成本，也不替它发布。
const OUTPUT = 216.3;   // 完工产出（吨），与流转平衡表、材质统计同数
const INPUT = 253;    // 主料投入（吨），与消耗页、材料差异页同数

const ITEMS = [
  {
    id: 'MAT_MAIN', name: '主料 · 铝棒', amount: 5523045, mom: -1.8, link: '#material-consumption',
    base: '按材质分别计价，单价取采购当月加权均价',
    parts: [['6063', 2226515, '101.9 吨 × 21,850'], ['6061', 1451970, '65.7 吨 × 22,100'], ['6005', 1055020, '49.3 吨 × 21,400'], ['6060', 483000, '23 吨 × 21,000'], ['7005', 306540, '13.1 吨 × 23,400']],
  },
  {
    id: 'MAT_AUX', name: '辅料 · 粉与包装', amount: 196311, mom: 2.4, link: '#aux-material',
    base: '按领用净耗（领用 − 退料）计价',
    parts: [['粉末 · 银灰', 46129, '1,774.2 kg × 26'], ['粉末 · 深灰', 44159, '1,577.1 kg × 28'], ['包装纸角', 55373, '17,304 件 × 3.2'], ['缠绕膜', 50650, '4,052 卷 × 12.5']],
  },
  {
    id: 'LABOR', name: '直接人工', amount: 205920, mom: 0, link: '#payroll-calculation',
    base: '按实际工时与计件系数归集；与工资应付分开，不互相替代',
    parts: [['挤压（8.6 吨/人）', 115200, '16 人 × 7,200'], ['精整/喷涂/包装', 90720, '27 人 × 3,360']],
  },
  {
    id: 'ENERGY', name: '能源', amount: 99883, mom: 3.1, link: '#material-consumption',
    base: '按确认用量 × 当月单价；不按设备铭牌功率估',
    parts: [['电（挤压+时效）', 54508, '75,705 kWh × 0.72'], ['天然气（喷涂固化）', 40583, '12,682.3 m³ × 3.2'], ['水', 4792, '1,916.6 吨 × 2.5']],
  },
  {
    id: 'SUB', name: '委外加工', amount: 88788, mom: -0.6, link: '#subcontracting',
    base: '氧化按吨计价，取当月对账后的应付',
    parts: [['阳极氧化', 88788, '211.4 吨 × 420']],
  },
  {
    id: 'MOH', name: '制造费用', amount: 225373, mom: 1.2, link: '#equipment',
    base: '折旧 + 模具摊销 + 维修，按月固定分摊到产出吨',
    parts: [['设备折旧', 145042], ['模具摊销', 53554], ['维修与备件', 26777]],
  },
];

const yuan = v => `¥ ${Math.round(v).toLocaleString('zh-CN')}`;
const per = v => (v / OUTPUT).toFixed(1);

export default function CostMonthly() {
  const [selected, setSelected] = useWorkspaceState('cm.sel.v1', 'MAT_MAIN');
  const [onlyTop, setOnlyTop] = useWorkspaceState('cm.top.v1', '全部');

  const total = ITEMS.reduce((s, r) => s + r.amount, 0);
  const rows = ITEMS.map(r => ({...r, unit: r.amount / OUTPUT, share: r.amount / total * 100}))
    .sort((a, b) => b.amount - a.amount);
  const shown = onlyTop === '材料两项' ? rows.filter(r => r.id.startsWith('MAT')) : rows;
  const current = rows.find(r => r.id === selected) || rows[0];
  const matAmount = ITEMS.filter(r => r.id.startsWith('MAT')).reduce((s, r) => s + r.amount, 0);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">FIN-06 · 月度成本</p>
        <h1>成本月度汇总</h1>
        <p className="rp-sub">
          把成本页按工单算出来的钱，<b>按月合计一次</b>，回答三个问题：每吨成本多少、钱花在哪一项、和消耗/流转页对不对得上。
          这里只读——改工单成本去 <a className="rp-link" href="#costing">成本核算与发布</a>。
        </p>
      </div>
      <div className="rp-sum" role="group" aria-label="本月成本概况">
        <div><span>本月总成本</span><strong>{yuan(total)}</strong><small>2026-11 · 六项合计</small></div>
        <div><span>单位成本</span><strong>{yuan(total / OUTPUT)}<em className="cm-per">/吨</em></strong><small>产出 {OUTPUT} 吨</small></div>
        <div><span>投入 / 产出</span><strong>{INPUT} / {OUTPUT} 吨</strong><small>成品率 {(OUTPUT / INPUT * 100).toFixed(1)}%</small></div>
        <div><span>材料占比</span><strong>{(matAmount / total * 100).toFixed(1)}%</strong><small>铝价一动，全月成本跟着动</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <label className="rp-select">范围
        <select value={onlyTop} onChange={e => setOnlyTop(e.target.value)}>
          <option value="全部">全部六项</option><option value="材料两项">只看材料</option>
        </select>
      </label>
      <span className="rp-muted">金额保留到元；单吨成本由金额 ÷ 产出实时算出，不单独维护。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '26%'}} /><col style={{width: '19%'}} /><col style={{width: '17%'}} /><col style={{width: '14%'}} /><col style={{width: '24%'}} /></colgroup>
            <thead><tr><th>成本项目</th><th>本月金额</th><th>单吨成本</th><th>占比</th><th>环比</th></tr></thead>
            <tbody>{shown.map(r => <tr key={r.id} className={r.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.name}</button></td>
              <td className="is-num">{yuan(r.amount)}</td>
              <td className="is-num">{yuan(r.unit)}</td>
              <td className="is-num">{r.share.toFixed(1)}%</td>
              <td className={`is-num ${r.mom > 0 ? 'cm-up' : r.mom < 0 ? 'cm-down' : ''}`}>{r.mom > 0 ? '+' : ''}{r.mom}%</td>
            </tr>)}
            <tr className="cm-total"><td>合计</td><td className="is-num">{yuan(total)}</td><td className="is-num">{yuan(total / OUTPUT)}</td><td className="is-num">100.0%</td><td className="is-num">—</td></tr>
            </tbody>
          </table>
        </div>
        <p className="rp-muted">环比涨用红色、跌用绿色（材料跌价是好事）；材料两项占九成，铝价每涨 100 元/吨，全月成本约增 {Math.round(INPUT * 100).toLocaleString('zh-CN')} 元。</p>
      </section>

      <aside className="rp-detail" aria-label="成本项目构成">
        <header className="rp-detail-head"><small>2026-11 · 占 {current.share.toFixed(1)}%</small><strong>{current.name}</strong></header>
        <dl className="rp-facts">
          <div><dt>本月金额</dt><dd>{yuan(current.amount)}</dd></div>
          <div><dt>单吨成本</dt><dd>{yuan(current.unit)} / 吨</dd></div>
          <div><dt>计价口径</dt><dd>{current.base}</dd></div>
          <div><dt>环比</dt><dd>{current.mom > 0 ? '+' : ''}{current.mom}%</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>这一项怎么来的</strong><small>逐笔可核</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            {current.parts.map(([t, v, f]) => <div key={t}><dt>{t}</dt><dd>{yuan(v)}<small className="cm-f">　{f}</small></dd></div>)}
          </ul>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>交叉对账</strong><small>三个数必须对得上</small></p>
          <p className="rp-formula">
            ① 主料 {INPUT} 吨 ↔ <a className="rp-link" href="#material-consumption">物料消耗</a> 的净耗；
            ② 产出 {OUTPUT} 吨 ↔ <a className="rp-link" href="#product-flow-balance">流转平衡</a> 的完工；
            ③ 单位成本 {yuan(total / OUTPUT)} = {yuan(total)} ÷ {OUTPUT} 吨。
          </p>
          <p className="rp-muted">任一处不等，先查期间与是否含在制，再查计价版本——顺序反了会白找一天。</p>
        </div>

        <details className="rp-fold" open>
          <summary>与成本页（FIN-05）是什么关系</summary>
          <ul>
            <li><strong>粒度不同</strong><span>那边按工单 / 材料原子算（100 kg 级用途链）；这边按月合计，是它的汇总视图。</span></li>
            <li><strong>同版本</strong><span>两边用同一标准成本版本；本页不另立单价。</span></li>
            <li><strong>月额待核</strong><span>月度总额要等成本页当月发布后再对一次；对不上以成本页为准，改本页的展示而不是改那边的数。</span></li>
          </ul>
        </details>
        <details className="rp-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不能发布成本</strong><span>发布在成本页，需五源齐备与批准。</span></li>
            <li><strong>不能改单价</strong><span>单价来自采购与标准成本，这里只做乘法。</span></li>
            <li><strong>不能跨月相加</strong><span>一期一表；跨月看环比列或月度趋势。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
