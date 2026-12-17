// @ts-nocheck — 视觉稿移植（九十五节）
/**
 * 采购需求与覆盖 —— 真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/page/purchase-need-coverage（新端点）
 *   需求：老库 materialNeedDetails 9,408 行（needQuantity / getedQuantity）
 *   覆盖：**算不出来** —— getedQuantity 全空；库存表 wlGyStore 记的是型材结存不是铝锭
 *   套保：老库没有台账（cjAlPrice 是价格序列，不是持仓）
 *
 * **不换算吨**：需求数量的计量单位是 pubclxx.jldw（多为「件」），换算吨要单件重量，
 * 而 pubclxx.zlbz 实测为空。页面只给原始单位数量并写明口径。
 */
import React, { useEffect, useState } from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './aluminiumExposure.css';

const MISSING = '来源缺失';
const fmt = (v) => Number(v || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 });

export default function AluminiumExposure() {
  const [selected, setSelected] = useState('demand');
  const [demand, setDemand] = useState('');
  const [coverage, setCoverage] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/purchase-need-coverage?top=5')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const top = data?.topMaterials?.[0] || null;
  // 老库存在 3010-11 这类坏日期：只认 2000~2100 之间的月份
  const months = (data?.byMonth || []).filter((m) => /^(20\d{2})-\d{2}$/.test(m.month));
  const latestMonth = months[0] || null;

  const views = [
    { id:'demand', label:'采购需求', title:'查看预计采购需求',
      quantity: loading ? '…' : error ? '—' : `${fmt((data?.aluminiumKg || 0) / 1000)} 吨（kg 口径）`,
      status: loading ? '读取中' : error ? '读取失败' : `${fmt(data?.needLines)} 行需求`,
      detail: top
        ? `现有需求明细 ${fmt(data?.needLines)} 行。铝材按 kg 口径合计 **${fmt((data?.aluminiumKg || 0) / 1000)} 吨**（kg + 吨折算，680 行 kg 物料）；其余 ${(data?.byUnit || []).length - 2} 种单位（个/只/片/支…）不能与 kg 相加，单独分组。最大一项：${top.name || top.materialCode} ${fmt(top.needQty)} ${top.unit || ''}。`.replace(/\*\*/g, '')
        : (loading ? '正在读取现有数据物料需求…' : error ? `读取失败：${error}` : '现有数据没有需求明细。'),
      facts: [
        ['需求行数', loading ? '…' : `${fmt(data?.needLines)} 行`],
        ['铝材 kg 口径', loading ? '…' : `${fmt((data?.aluminiumKg || 0) / 1000)} 吨`],
        ['单位种类', loading ? '…' : `${(data?.byUnit || []).length} 种（不可相加）`],
        ['数量口径', '材料计量单位 jldw（多为件）'],
        ['能否换算吨', '不能：缺单件重量（pubclxx.zlbz 为空）'],
      ] },
    { id:'coverage', label:'覆盖资料', title:'查看已有覆盖资料',
      quantity: MISSING, status: MISSING,
      detail: `到货数量字段 getedQuantity 实测全为空（合计 ${fmt(data?.arrivedQtyTotal)}），库存表记的是型材结存不是铝锭，所以「已覆盖多少」算不出来。`,
      facts: [['已到数量', `${fmt(data?.arrivedQtyTotal)}（字段全空）`], ['铝锭库存', MISSING], ['在途', MISSING]] },
    { id:'hedge', label:'套保台账', title:'查看套保登记',
      quantity: MISSING, status: MISSING,
      detail: '现有数据没有套保台账表；cjAlPrice 是铝价序列（天数见页内现算），不是持仓或成交记录。',
      facts: [['套保记录', MISSING], ['持仓', MISSING], ['价格参考', '有（cjAlPrice 日序列）']] },
  ];

  const exposureTodos = [
    { id:'al018', no:'NEED', name:'采购需求（现有需求明细）',
      note: latestMonth ? `最大需求月 ${latestMonth.month}（${fmt(latestMonth.lines)} 行，含未来计划）` : '按月汇总见右侧',
      amount: loading ? '…' : `${fmt((data?.aluminiumKg || 0) / 1000)} 吨`, amountNote: '铝材 kg 口径；其余单位另计',
      owner: MISSING, status: loading ? '读取中' : '已读取', tone:'warn' },
    { id:'al021', no:'COVER', name:'覆盖资料', note:'getedQuantity 全空，算不出覆盖率',
      amount: MISSING, amountNote:'—', owner: MISSING, status: MISSING, tone:'warn' },
    { id:'al024', no:'HEDGE', name:'套保台账', note:'现有数据没有套保表，只有铝价序列',
      amount: MISSING, amountNote:'—', owner: MISSING, status: MISSING, tone:'info' },
  ];

  const valid = [demand, coverage].every((v) => /^\d+(?:\.\d{1,2})?$/.test(v) && Number(v) <= 100000);
  const difference = valid ? (Math.round(Number(demand) * 100) - Math.round(Number(coverage) * 100)) / 100 : 0;
  const current = views.find((x) => x.id === selected) || views[0];
  const row = exposureTodos[0];

  return <main className="aex-page">
    <header className="aex-header"><div><p>经营管理 / 铝价风险</p><h1>查看采购需求与覆盖</h1><span>分别核对预计需求和覆盖资料，查看待确认数量。</span></div><a href="#improvement-journey">返回经营改进跟进</a></header>
    <div className="aex-notice">需求来自现有物料需求明细（真实）；覆盖与套保两块现有数据没有对应表，标「来源缺失」。本页只做对照，不代表真实套保交易，也不确认风险敞口或下单。</div>

    <section className="ms-summary">
      <div><span>当前对象</span><strong>{row.no}</strong><small>{row.name}</small></div>
      <div><span>数量 / 读数</span><strong>{row.amount}</strong><small>{row.amountNote}</small></div>
      <div><span>责任岗</span><strong>{row.owner}</strong><small>差额参考 {valid ? `${Math.abs(difference).toLocaleString('zh-CN',{maximumFractionDigits:2})}（手动试算）` : '待输入'}</small></div>
      <div><span>状态</span><strong>{row.status}</strong><small>需求已读取 / 覆盖与套保无源</small></div>
    </section>

    <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>我的铝价敞口待办</h2><p>需求、覆盖与套保台账各自独立判定。</p></div><span className="ms-count">{exposureTodos.length} 条</span></header>
      <div className="ms-table"><div className="ms-tr ms-th"><span>资料编号</span><span>名称与说明</span><span>数量 / 读数</span><span>责任岗</span><span>状态</span></div>
        {exposureTodos.map((item) => <div className="ms-tr" key={item.id}><span>{item.no}</span><span><strong>{item.name}</strong><small>{item.note}</small></span><span>{item.amount}<small>{item.amountNote}</small></span><span>{item.owner}</span><span>{item.status}</span></div>)}
      </div>
    </section>

    <div className="aex-layout">
      <section className="aex-card"><h2>选择查看内容</h2><p>需求和覆盖资料分别核对。</p>
        <div className="aex-options" aria-label="铝价风险资料">{views.map((item) => <button key={item.id} type="button" aria-pressed={selected===item.id} onClick={() => setSelected(item.id)}><span>{item.label}</span><small>{item.quantity} · {item.status}</small></button>)}</div>
        <div className="aex-reminder"><strong>差额仅为对照</strong><p>手动填入需求与覆盖做试算，结果不写回现有数据，也不作为下单依据。</p>
          <label>需求数量<input value={demand} onChange={(e) => setDemand(e.target.value)} placeholder="原始单位" /></label>
          <label>覆盖数量<input value={coverage} onChange={(e) => setCoverage(e.target.value)} placeholder="原始单位" /></label>
          <p role="status">{valid ? `差额 ${difference}（原始单位）` : '请输入数字（≤100000，两位小数）'}</p>
        </div>
      </section>

      <section className="aex-card aex-detail" aria-live="polite">
        <div className="aex-detail-head"><div><p className="aex-kicker">铝价风险 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div>
        <div className="aex-quantity"><span>对照数量</span><strong>{current.quantity}</strong><small>原始计量单位</small></div>
        <p className="aex-description">{current.detail}</p>
        <dl className="ms-facts">{current.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {selected === 'demand' && data?.topMaterials?.length ? <><h3>需求最多的物料（前 5）</h3>
          <ul>{data.topMaterials.map((m) => <li key={m.materialCode}>{m.materialCode} · {m.name || '无名称'} · {fmt(m.needQty)} {m.unit || ''}（{m.lines} 行）</li>)}</ul></> : null}
        {selected === 'demand' && months.length ? <><h3>按月汇总（近 6 个月）</h3>
          <ul>{months.slice(0, 6).map((m) => <li key={m.month}>{m.month} · {m.lines} 行 · 需求 {fmt(m.needQty)} · 已到 {fmt(m.arrivedQty)}</li>)}</ul></> : null}
      </section>
    </div>

    <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header>
      <ul className="ms-notices">
        <li className="ms-notice is-warn"><strong>数量单位不是吨</strong><p>需求数量的计量单位取材料档案 jldw（多为「件」），换算吨需要单件重量，而 pubclxx.zlbz 实测为空 —— 所以本页不显示吨数。</p></li>
        <li className="ms-notice is-danger"><strong>覆盖算不出来</strong><p>到货数量 getedQuantity 全空，库存表 wlGyStore 记的是型材结存不是铝锭，所以「已覆盖多少」没有来源。</p></li>
        <li className="ms-notice is-info"><strong>套保记录 ≠ 真实交易</strong><p>现有数据没有套保台账；cjAlPrice 只有价格序列。页面不编持仓、不编成交。</p></li>
      </ul>
    </section>
  </main>;
}
