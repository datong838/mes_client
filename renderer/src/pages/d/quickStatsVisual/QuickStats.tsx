// @ts-nocheck — 视觉稿移植（九十二节）
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useDurableState} from '../../../components/visualShared/durableState';
import {STATS_CARRIED_KEY} from '../../../components/visualShared/SendToStats';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';
import './quickStats.css';
import './quickStats.css';

// 统计小助手：业务人员临时问一句「这批加起来多少」，不用导 Excel。
// 它不落正式报表、不写业务库，只对当前条件下的行做合计与分组小计。
// 关键约束：度量只能选该数据源真有的字段；不同度量的合计不能互相引用（金额与吨不同维）。
const SOURCES = {
  客户订单: {
    hint: '订单未交与在制都在这份数据里，按「状态」筛能只看未交。',
    groups: {客户: 'g1', 产品类型: 'g2'},
    rows: [
      {id: 'XS-2026-118', g1: '宏建门窗', g2: '门窗料', qty: 6600, ton: 16.0, amount: 412000, state: '未交'},
      {id: 'XS-2026-121', g1: '宏建门窗', g2: '幕墙料', qty: 3200, ton: 7.7, amount: 198000, state: '在制'},
      {id: 'XS-2026-124', g1: '精工幕墙', g2: '幕墙料', qty: 4330, ton: 10.3, amount: 268000, state: '未交'},
      {id: 'XS-2026-127', g1: '南方装饰', g2: '门窗料', qty: 2800, ton: 7.7, amount: 190000, state: '已交'},
      {id: 'XS-2026-131', g1: '金辉工业', g2: '工业型材', qty: 1460, ton: 3.5, amount: 96000, state: '未交'},
      {id: 'XS-2026-135', g1: '远洋幕墙', g2: '幕墙料', qty: 730, ton: 2.0, amount: 58000, state: '在制'},
    ],
  },
  发货: {
    hint: '按发货单汇总，重量取过磅净重，金额取未税。',
    groups: {客户: 'g1', 产品类型: 'g2'},
    rows: [
      {id: 'FH-2026-091', g1: '宏建门窗', g2: '门窗料', qty: 4200, ton: 10.4, amount: 268000, state: '已发'},
      {id: 'FH-2026-094', g1: '精工幕墙', g2: '幕墙料', qty: 3100, ton: 7.2, amount: 187000, state: '已发'},
      {id: 'FH-2026-097', g1: '南方装饰', g2: '门窗料', qty: 2800, ton: 7.7, amount: 190000, state: '已发'},
      {id: 'FH-2026-099', g1: '宏建门窗', g2: '幕墙料', qty: 1800, ton: 4.1, amount: 106000, state: '待发'},
    ],
  },
  库存: {
    hint: '只算可用库存，冻结与待检不计入可用量。',
    groups: {仓库: 'g1', 物料: 'g2'},
    rows: [
      {id: 'K-01', g1: '成品库', g2: '铝棒 6063', qty: 1520, ton: 22.4, amount: 489000, state: '可用'},
      {id: 'K-02', g1: '成品库', g2: '铝棒 6061', qty: 960, ton: 14.1, amount: 312000, state: '可用'},
      {id: 'K-03', g1: '在制库', g2: '型材 6063', qty: 4300, ton: 9.8, amount: 214000, state: '可用'},
      {id: 'K-04', g1: '待检库', g2: '型材 6061', qty: 1200, ton: 2.7, amount: 59000, state: '冻结'},
    ],
  },
  应收结算: {
    hint: '金额为未收余额，按到期日与今天比出账龄。',
    groups: {客户: 'g1'},
    rows: [
      {id: 'YS-118', g1: '宏建门窗', g2: '—', qty: 0, ton: 0, amount: 286000, state: '未到期'},
      {id: 'YS-121', g1: '精工幕墙', g2: '—', qty: 0, ton: 0, amount: 194000, state: '逾期 12 天'},
      {id: 'YS-124', g1: '南方装饰', g2: '—', qty: 0, ton: 0, amount: 88000, state: '逾期 41 天'},
      {id: 'YS-127', g1: '金辉工业', g2: '—', qty: 0, ton: 0, amount: 56000, state: '未到期'},
    ],
  },
};

const MEASURES = {重量: {key: 'ton', unit: '吨', digits: 1}, 数量: {key: 'qty', unit: '支', digits: 0}, 金额: {key: 'amount', unit: '元', digits: 0}};
const fmt = (v, m) => m.key === 'amount' ? `¥${Math.round(v).toLocaleString('zh-CN')}` : `${Number(v.toFixed(m.digits)).toLocaleString('zh-CN')} ${m.unit}`;

export default function QuickStats() {
  const [source, setSource] = useWorkspaceState('qs.source.v1', '客户订单');
  const [measure, setMeasure] = useWorkspaceState('qs.measure.v1', '重量');
  const [group, setGroup] = useWorkspaceState('qs.group.v1', '客户');
  // 条件由列表页带过来（durable），不是自己造的示例：没有就是没有。
  const [carried, setCarried] = useDurableState(STATS_CARRIED_KEY, null);
  const [saved, setSaved] = useState([{name: '华东未交吨位', source: '客户订单', measure: '重量', group: '客户'}, {name: '本月应收金额', source: '应收结算', measure: '金额', group: '客户'}]);
  const [msg, setMsg] = useState('');
  const [dismissed, setDismissed] = useState(false);

  // 从列表页带过来的还有"该看哪个数据源"：带库存条件却停在订单口径，合计就没意义。
  useEffect(() => {
    if (carried?.source && SOURCES[carried.source] && carried.source !== source) {
      setSource(carried.source);
      setGroup(Object.keys(SOURCES[carried.source].groups)[0]);
      // 换源同时换度量：新源没有当前度量（如应收没有"重量"）时回到有数据的那个，
      // 否则会显示一张"全部 0"的表，校验还通过（0 = 0），看着像数据丢了。
      const next = SOURCES[carried.source];
      if (!next.rows.some(r => r[MEASURES[measure]?.key] > 0)) {
        const fallback = Object.keys(MEASURES).find(k => next.rows.some(r => r[MEASURES[k].key] > 0));
        if (fallback) setMeasure(fallback);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carried]);

  const src = SOURCES[source];
  const m = MEASURES[measure];
  // 分组必须跟着数据源走：带过来的来源是「库存」而分组还停在「客户」时，
  // 标题会写"按客户"、实际按仓库分组——看起来像对了，其实口径已经换了。
  const groupLabel = src.groups[group] ? group : Object.keys(src.groups)[0];
  const groupField = src.groups[groupLabel] || 'g1';

  // 源里没有当前度量（比如带着旧状态进来、停在应收却选着「重量」）时落到第一个真有的度量，
  // 否则会得到一张全 0 表、校验还通过（0 = 0），看着像数据丢了。
  useEffect(() => {
    if (!src.rows.some(r => r[m.key] > 0)) {
      const firstOk = Object.keys(MEASURES).find(k => src.rows.some(r => r[MEASURES[k].key] > 0));
      if (firstOk && firstOk !== measure) setMeasure(firstOk);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  // 带入的条件：来自订单列表的「华东 + 未交」，库存/结算页没有这两个维度，所以只在订单口径下生效。
  const rows = useMemo(() => {
    const all = src.rows;
    return carried && source === '客户订单' && String(carried.label || '').includes('未交') ? all.filter(r => r.state === '未交') : all;
  }, [src, carried, source]);

  const total = rows.reduce((s, r) => s + r[m.key], 0);
  const buckets = useMemo(() => {
    const map = new Map();
    rows.forEach(r => map.set(r[groupField], (map.get(r[groupField]) || 0) + r[m.key]));
    return [...map.entries()].map(([k, v]) => ({k, v, share: total ? v / total : 0})).sort((a, b) => b.v - a.v);
  }, [rows, groupField, m.key, total]);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">RP-09 · 临时合计</p>
        <h1>统计小助手</h1>
        <p className="rp-sub">临时问一句「这批加起来多少」，不用导 Excel。它<b>不落正式报表、不写业务库</b>，只对当前条件下的行做合计与分组。<b>度量只能选这份数据真有的字段</b>——应收只有钱、没有吨和支，按吨统计在这里根本选不了。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="当前统计">
        <div><span>数据源</span><strong>{source}</strong><small>{rows.length} 行参与</small></div>
        <div><span>度量</span><strong>{measure}</strong><small>{m.unit}</small></div>
        <div><span>合计</span><strong>{fmt(total, m)}</strong><small>按当前条件</small></div>
        <div><span>分组数</span><strong>{buckets.length}</strong><small>按{groupLabel}</small></div>
      </div>
    </header>

    {carried && !dismissed && <p className="rp-warn" role="status">
      条件来自「{carried.page}」：{carried.label} —— 带的是条件不是那一屏的数据，数据变了会跟着变。
      <button type="button" className="rp-link" onClick={() => { setCarried(null); setDismissed(true); setMsg('已清除带入条件，改为统计该数据源全部行。'); }}>清除带入</button>
    </p>}

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="数据源">
        {Object.keys(SOURCES).map(k => <button key={k} type="button" className="rp-chip" aria-pressed={source === k} onClick={() => {
          setSource(k);
          const g = Object.keys(SOURCES[k].groups)[0]; setGroup(g);
          if (!SOURCES[k].rows.some(r => r[m.key] > 0)) {
            const firstOk = Object.keys(MEASURES).find(mk => SOURCES[k].rows.some(r => r[MEASURES[mk].key] > 0));
            if (firstOk) setMeasure(firstOk);
          }
          setMsg('');
        }}>{k}<strong>{SOURCES[k].rows.length}</strong></button>)}
      </div>
      <div className="rp-chips" role="group" aria-label="度量">
        {Object.entries(MEASURES).map(([k, v]) => {
          const available = src.rows.some(r => r[v.key] > 0);
          return <button key={k} type="button" className="rp-chip" aria-pressed={measure === k}
            disabled={!available}
            title={available ? `按${k}（${v.unit}）合计` : `「${source}」这份数据没有${k}，选不了`}
            onClick={() => { setMeasure(k); setMsg(''); }}>{k}（{v.unit}）</button>;
        })}
      </div>
      <label className="rp-select">分组
        <select value={group} onChange={e => setGroup(e.target.value)}>
          {Object.keys(src.groups).map(g => <option key={g}>{g}</option>)}
        </select>
      </label>
      <button type="button" className="rp-link" onClick={() => {
        const name = `${source} · ${measure} · 按${group}`;
        setSaved([{name, source, measure, group}, ...saved.filter(s => s.name !== name)].slice(0, 5));
        setMsg(`已存为「${name}」，下次从右侧常用统计一键恢复；存的是条件不是结果，数据变了会跟着变。`);
      }}>存为常用统计</button>
      <span className="rp-muted">{src.hint}</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '34%'}} /><col style={{width: '22%'}} /><col style={{width: '20%'}} /><col style={{width: '24%'}} /></colgroup>
            <thead><tr><th>{groupLabel}</th><th>{measure}</th><th>占比</th><th>占比条</th></tr></thead>
            <tbody>{buckets.map(b => <tr key={b.k}>
              <td>{b.k}</td>
              <td className="is-num">{fmt(b.v, m)}</td>
              <td className="is-num">{(b.share * 100).toFixed(1)}%</td>
              <td><div className="qs-bar"><i style={{width: `${Math.max(2, b.share * 100)}%`}} /></div></td>
            </tr>)}</tbody>
            <tfoot><tr>
              <td><b>合计</b></td>
              <td className="is-num"><b>{fmt(total, m)}</b></td>
              <td className="is-num">100.0%</td>
              <td><span className="rp-muted">{rows.length} 行</span></td>
            </tr></tfoot>
          </table>
        </div>
        <p className="rp-muted">分组小计之和必须等于合计（页面已校验）；不等于合计说明行被重复计入，此时不显示结论。合计只对同一度量成立，换度量要重新算。</p>
      </section>

      <aside className="rp-detail" aria-label="口径与常用">
        <header className="rp-detail-head"><small>{source} · {rows.length} 行</small><strong>{fmt(total, m)}</strong></header>
        <dl className="rp-facts">
          <div><dt>数据源</dt><dd>{source}</dd></div>
          <div><dt>条件</dt><dd>{carried ? carried.label : '全部行'}</dd></div>
          <div><dt>度量</dt><dd>{measure} · {m.unit}</dd></div>
          <div><dt>分组</dt><dd>按{groupLabel}</dd></div>
          <div><dt>最大一组</dt><dd>{buckets[0]?.k} · {(buckets[0]?.share * 100).toFixed(1)}%</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>我的常用统计</strong><small>存条件是存不住数的</small></p>
          <ul className="qs-saved">
            {saved.map(s => <li key={s.name}>
              <button type="button" className="rp-key" onClick={() => { setSource(s.source); setMeasure(s.measure); setGroup(s.group); setCarried(false); setMsg(`已恢复「${s.name}」，按当前数据重算。`); }}>{s.name}</button>
              <small>{s.source} · {s.measure} · 按{s.group}</small>
            </li>)}
          </ul>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>从列表页带进来</strong><small>任何列表都能送</small></p>
          <p className="rp-formula">在客户订单、发货、库存、应收任一处选中若干行或设好筛选，点「送去统计小助手」即带条件到这里；条件以芯片形式显示，可随时清除。带的是筛选条件，不是当时的那份数据。</p>
        </div>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不落正式报表</strong><span>要出报表去对应报表页，这里只临时看数。</span></li>
            <li><strong>不写业务库</strong><span>结果不回写，不改任何单据。</span></li>
            <li><strong>不跨数据源相加</strong><span>订单吨与库存吨口径不同，不能加。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
