// @ts-nocheck — 视觉稿移植（九十二节）
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import './costMonthly.css';

// 成本月度汇总：把「工单 / 材料原子」口径的成本页按月合计一次，只为回答三个问题——
// 这个月每吨成本多少、钱花在哪一项、和消耗页/流转页的数对不对得上。
// 与 #costing（FIN-05）的关系必须写在页面上：那边是按工单算的、可冻结可发布；
// 这边只是它的月度视图，不能反过来改工单成本，也不替它发布。
// ── 真实数据（2026-12-08，契约卡 06 / 纪律 6）────────────────────────────────
// 端点 page/cost-monthly：材料成本取自 clpdbnr（price × hssl，按 kjqj 期间）；
// 工时取 statWorkerMonthly；主料投入按单位分组；完工产出 produceFinishDetails.quantity。
// 六项成本科目中**只有材料成本有源**，其余四项库内无成本核算结果表 →
// 金额显式置 null，页面渲染为「—」并标注「源系统无成本核算结果」，绝不填占位金额。
const ITEM_DEFS = [
  {id: 'MAT_MAIN', name: '主料 · 铝棒', link: '#material-consumption',
   base: '材料成本取 clpdbnr：单价 × 回损量，按会计期间 kjqj 汇总'},
  {id: 'MAT_AUX', name: '辅料 · 粉与包装', link: '#aux-material',
   base: '源系统无按科目的成本核算结果，暂不可得'},
  {id: 'LABOR', name: '直接人工', link: '#payroll-calculation',
   base: '源系统无人工成本核算结果（有工时，无金额）'},
  {id: 'ENERGY', name: '能源', link: '#material-consumption',
   base: '源系统无能源成本核算结果'},
  {id: 'SUB', name: '委外加工', link: '#subcontracting',
   base: '委外加工单价 jsdj 全为 0，加工费不可得'},
  {id: 'MOH', name: '制造费用', link: '#equipment',
   base: '源系统无制造费用核算结果'},
];

const NO_SOURCE = '源系统无成本核算结果';
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const yuan = (v) => (isNum(v) ? `¥ ${Math.round(v).toLocaleString('zh-CN')}` : '—');
const pct = (v, d = 1) => (isNum(v) ? `${v.toFixed(d)}%` : '—');
const numOr = (v, d = 1) => (isNum(v) ? v.toFixed(d) : '—');

export default function CostMonthly() {
  const [selected, setSelected] = useWorkspaceState('cm.sel.v1', 'MAT_MAIN');
  const [onlyTop, setOnlyTop] = useWorkspaceState('cm.top.v1', '全部');

  const [api, setApi] = useState({loading: true, error: '', data: null});
  useEffect(() => {
    let alive = true;
    // 材料成本源表 clpdbnr 仅 2024-07/08 两期有数，先取有数期次；
    // 其余期间返回成本项为空，页面按「无源」如实显示。
    fetch('/api/tnet/page/cost-monthly?period=2024-08', {headers: {Accept: 'application/json'}})
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { if (alive) setApi({loading: false, error: '', data: j}); })
      .catch(e => { if (alive) setApi({loading: false, error: (e && e.message) || '加载失败', data: null}); });
    return () => { alive = false; };
  }, []);

  const d = api.data;
  const periodLabel = d?.period || '—';
  const materialAmount = d?.costItems?.[0]?.amount ?? null;
  const laborInfo = d?.labor || null;
  const inputRow = (d?.inputUnits || []).find(u => /kg/i.test(u.uom || '')) || (d?.inputUnits || [])[0] || null;
  const outputRow = (d?.outputUnits || [])[0] || null;

  // 六项科目：只有材料成本有金额；其余为 null（渲染「—」+ 无源说明）
  const rows = useMemo(() => ITEM_DEFS.map(def => ({
    ...def,
    amount: def.id === 'MAT_MAIN' ? materialAmount : null,
    mom: null,
    unit: null,   // 单吨成本需要「产出吨」，源表 quantity 无统一单位 → 不计算
  })), [materialAmount]);

  const total = rows.reduce((s, r) => s + (isNum(r.amount) ? r.amount : 0), 0);
  const withShare = rows.map(r => ({...r, share: isNum(r.amount) && total > 0 ? r.amount / total * 100 : null}));
  const shown = onlyTop === '材料两项' ? withShare.filter(r => r.id.startsWith('MAT')) : withShare;
  const current = withShare.find(r => r.id === selected) || withShare[0] || null;
  const matAmount = materialAmount;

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
        <div><span>材料成本合计</span><strong>{api.loading ? '读取中' : yuan(total)}</strong><small>{periodLabel} · 仅材料科目有源</small></div>
        <div><span>单吨成本</span><strong>—<em className="cm-per">/吨</em></strong><small>完工产出无统一单位，不计算</small></div>
        <div><span>主料投入 / 完工产出</span><strong>{inputRow ? Math.round(inputRow.qty).toLocaleString('zh-CN') + ' ' + inputRow.uom : '—'} / {outputRow ? Math.round(outputRow.qty).toLocaleString('zh-CN') : '—'}</strong><small>{inputRow ? '投入按单位分组' : '该期无材料出库记录（出库自 2024-09 起）'} · 产出源表无单位</small></div>
        <div><span>工时</span><strong>{laborInfo ? Math.round(laborInfo.totalMinutes / 60).toLocaleString('zh-CN') + ' 小时' : '—'}</strong><small>{laborInfo ? laborInfo.workers + ' 人 · ' + laborInfo.activeDays + ' 出勤日' : '无工时数据'}</small></div>
      </div>
    </header>

    <div className="inline-note" role="status">
      <span>
        数据源：材料成本取 <b>clpdbnr</b>（单价 × 回损，按会计期间）· 工时取 <b>statWorkerMonthly</b> · 完工产出取 <b>produceFinishDetails.quantity</b>。
        <b>期间不重叠</b>：成本仅 2024-07/08 两期有数，材料出库自 2024-09 起 —— 同期的「投入」不可得，故不计算单耗与单吨成本。
        直接人工 / 能源 / 委外加工 / 制造费用在源系统无成本核算结果，金额显示为 —，不填占位值。
      </span>
    </div>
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
            <tbody>{shown.map(r => <tr key={r.id} className={r.id === current?.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.name}</button></td>
              <td className="is-num">{yuan(r.amount)}</td>
              <td className="is-num">{yuan(r.unit)}</td>
              <td className="is-num">{pct(r.share)}</td>
              <td className={`is-num ${isNum(r.mom) && r.mom > 0 ? 'cm-up' : isNum(r.mom) && r.mom < 0 ? 'cm-down' : ''}`}>{isNum(r.mom) ? (r.mom > 0 ? '+' : '') + r.mom + '%' : '—'}</td>
            </tr>)}
            <tr className="cm-total"><td>合计（有源科目）</td><td className="is-num">{yuan(total)}</td><td className="is-num">—</td><td className="is-num">{total > 0 ? '100.0%' : '—'}</td><td className="is-num">—</td></tr>
            </tbody>
          </table>
        </div>
        <p className="rp-muted">环比需上月同口径金额才能算，本页暂无（不填占位值）。六项科目中仅材料成本有源，其余四项在源系统无成本核算结果。</p>
      </section>

      <aside className="rp-detail" aria-label="成本项目构成">
        <header className="rp-detail-head"><small>{periodLabel} · 占 {pct(current?.share)}</small><strong>{current?.name || '—'}</strong></header>
        <dl className="rp-facts">
          <div><dt>本月金额</dt><dd>{yuan(current?.amount)}{current && !isNum(current.amount) ? `（${NO_SOURCE}）` : ''}</dd></div>
          <div><dt>单吨成本</dt><dd>{yuan(current?.unit)} / 吨</dd></div>
          <div><dt>计价口径</dt><dd>{current?.base || '—'}</dd></div>
          <div><dt>环比</dt><dd>{isNum(current?.mom) ? (current.mom > 0 ? '+' : '') + current.mom + '%' : '—'}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>这一项怎么来的</strong><small>逐笔可核</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            {isNum(current?.amount) ? <div><dt>材料成本</dt><dd>{yuan(current.amount)}<small className="cm-f">　clpdbnr：单价 × 回损量，按会计期间汇总</small></dd></div> : <div><dt>逐项构成</dt><dd>—<small className="cm-f">　{NO_SOURCE}，不拆分</small></dd></div>}
          </ul>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>交叉对账</strong><small>三个数必须对得上</small></p>
          <p className="rp-formula">
            ① 主料投入 {inputRow ? Math.round(inputRow.qty).toLocaleString('zh-CN') + ' ' + inputRow.uom : '—'} ↔ <a className="rp-link" href="#material-consumption">物料消耗</a> 的净耗；
            ② 完工产出 {outputRow ? Math.round(outputRow.qty).toLocaleString('zh-CN') + '（源表无单位）' : '—'} ↔ <a className="rp-link" href="#product-flow-balance">流转平衡</a>；
            ③ 单吨成本需要「产出吨」；源表 quantity 无统一单位，故本页不计算，避免给出一个看似精确的错数。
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
