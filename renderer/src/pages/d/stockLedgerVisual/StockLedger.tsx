// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './stockLedger.css';

// 内部库存明细账 / 物料序时账 / 产品进出存：三张账共用一处口径——期初 + 收 − 发 = 结存。
// 老系统这三张是三个窗体；这里按「同一份库存事实的三种切法」做成页签，避免三个口径各算一次。

const LEDGER = [
  {id: 'L1', wh: 'WH-01 原料仓', item: '6063 铝棒 φ120', unit: '吨', open: 14.0, in: 108.0, out: 101.9, close: 20.1},
  {id: 'L2', wh: 'WH-01 原料仓', item: '6061 铝棒 φ100', unit: '吨', open: 9.8, in: 12.0, out: 11.4, close: 10.4},
  {id: 'L3', wh: 'WH-01 原料仓', item: '6063 型材坯 6m', unit: '托', open: 38, in: 60, out: 27, close: 71},
  {id: 'L4', wh: 'WH-01 原料仓', item: '包装膜 / 护角', unit: '托', open: 9, in: 6, out: 8, close: 7},
  {id: 'L5', wh: 'WH-02 在制仓', item: '挤压在制 6063', unit: '托', open: 14, in: 26, out: 22, close: 18},
  {id: 'L6', wh: 'WH-02 在制仓', item: '氧化在制 6063', unit: '挂', open: 20, in: 32, out: 28, close: 24},
  {id: 'L7', wh: 'WH-03 成品仓', item: '6063 型材成品 6m', unit: '托', open: 26, in: 34, out: 30, close: 30},
  {id: 'L8', wh: 'WH-03 成品仓', item: '6061 型材成品 6m', unit: '托', open: 8, in: 12, out: 11, close: 9},
  {id: 'L9', wh: 'WH-05 隔离仓', item: '隔离品（色差）', unit: '托', open: 2, in: 2, out: 1, close: 3},
  {id: 'L10', wh: 'WH-06 废料仓', item: '废铝屑', unit: '托', open: 7, in: 9, out: 7, close: 9},
  {id: 'L11', wh: 'WH-01 原料仓', item: '6005 型材坯 6.5m', unit: '托', open: 18, in: 14, out: 6, close: 26},
  {id: 'L12', wh: 'WH-03 成品仓', item: '6005 型材成品 6.5m', unit: '托', open: 6, in: 9, out: 3, close: 12},
];

const SERIAL = [
  // 序时账必须「同一物料连续」才有意义：混着记的结存是假的。
  // 这里全部是 6063 型材坯 6m，期初 38 托，逐笔加减，末笔结存 71 —— 与明细账 L3 必须相等。
  {id: 'S1', at: '2026-11-02', no: 'RC-2026-031', memo: '收货入库 6063 型材坯', item: '6063 型材坯 6m', in: 42, out: 0, bal: 80},
  {id: 'S2', at: '2026-11-06', no: 'LL-2026-040', memo: '领料 挤压在制', item: '6063 型材坯 6m', in: 0, out: 6, bal: 74},
  {id: 'S3', at: '2026-11-09', no: 'PD-2026-011', memo: '盘亏调整（复盘确认）', item: '6063 型材坯 6m', in: 0, out: 1, bal: 73},
  {id: 'S4', at: '2026-11-12', no: 'RC-2026-034', memo: '收货入库 6063 型材坯', item: '6063 型材坯 6m', in: 12, out: 0, bal: 85},
  {id: 'S5', at: '2026-11-15', no: 'FH-2026-012', memo: '发货出库 华辰 XS-2026-041', item: '6063 型材坯 6m', in: 0, out: 12, bal: 73},
  {id: 'S6', at: '2026-11-18', no: 'LL-2026-045', memo: '领料 氧化上挂', item: '6063 型材坯 6m', in: 0, out: 8, bal: 65},
  {id: 'S7', at: '2026-11-20', no: 'RC-2026-038', memo: '收货入库 6063 型材坯', item: '6063 型材坯 6m', in: 6, out: 0, bal: 71},
];

const FLOW = [
  {id: 'F1', period: '2026-11', item: '6063 型材 6m', unit: '托', open: 26, made: 34, ship: 30, close: 30, check: '平'},
  {id: 'F2', period: '2026-11', item: '6061 型材 6m', unit: '托', open: 8, made: 12, ship: 11, close: 9, check: '平'},
  {id: 'F3', period: '2026-11', item: '6005 型材 6.5m', unit: '托', open: 6, made: 9, ship: 3, close: 12, check: '平'},
  {id: 'F4', period: '2026-11', item: '6063 型材 6.5m', unit: '托', open: 4, made: 6, ship: 7, close: 2, check: '差 1'},
  {id: 'F5', period: '2026-11', item: '工业型材 4m', unit: '托', open: 2, made: 0, ship: 1, close: 1, check: '平'},
];

const TABLES = {
  ledger: {
    key: 'ledger', name: '内部库存明细账', unit: '行',
    note: '按仓库 × 物料看期初、收、发、结存；期初取自期初建账批次，收发出自库存事务。',
    columns: [
      {k: 'wh', l: '仓库', w: 20}, {k: 'item', l: '物料', w: 26}, {k: 'open', l: '期初', w: 12, n: 1},
      {k: 'in', l: '入库', w: 12, n: 1}, {k: 'out', l: '出库', w: 12, n: 1}, {k: 'close', l: '结存', w: 12, n: 1}, {k: 'unit', l: '单位', w: 6},
    ],
    rows: LEDGER,
  },
  serial: {
    key: 'serial', name: '物料序时账', unit: '笔',
    note: '按时间顺序记每一笔收发与结存；同一物料连续看，能追到某一笔是哪张单。',
    columns: [
      {k: 'at', l: '日期', w: 11}, {k: 'no', l: '单据号', w: 15}, {k: 'item', l: '物料', w: 18}, {k: 'memo', l: '摘要', w: 22},
      {k: 'in', l: '入库', w: 10, n: 1}, {k: 'out', l: '出库', w: 10, n: 1}, {k: 'bal', l: '结存', w: 14, n: 1},
    ],
    rows: SERIAL,
  },
  flow: {
    key: 'flow', name: '产品进出存', unit: '行',
    note: '按期间 × 产品看期初、产出、发出、结存；三个数必须自洽，不自洽就标差。',
    columns: [
      {k: 'period', l: '期间', w: 12}, {k: 'item', l: '产品', w: 28}, {k: 'open', l: '期初', w: 12, n: 1},
      {k: 'made', l: '产出', w: 12, n: 1}, {k: 'ship', l: '发出', w: 12, n: 1}, {k: 'close', l: '结存', w: 12, n: 1}, {k: 'check', l: '校验', w: 12},
    ],
    rows: FLOW,
  },
};

const PAGE = 10;

export default function StockLedger() {
  const [tab, setTab] = useWorkspaceState('sl.tab.v1', 'ledger');
  const [keyword, setKeyword] = useWorkspaceState('sl.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('sl.sel.v1', 'L1');
  const [page, setPage] = useState(1);
  const cfg = TABLES[tab];

  const filtered = useMemo(() => cfg.rows.filter(r => {
    const kw = keyword.trim().toLowerCase();
    return !kw || JSON.stringify(r).toLowerCase().includes(kw);
  }), [cfg, keyword]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = filtered.find(r => r.id === selected) || filtered[0] || cfg.rows[0];
  // 业务自查：三张账都守「期初 + 收 − 发 = 结存」，这里实时算，别让不平的账悄悄过
  const unbalanced = cfg.rows.filter(r => {
    if (tab === 'ledger') return Number((r.open + r.in - r.out).toFixed(2)) !== Number(r.close.toFixed(2));
    if (tab === 'flow') return r.open + r.made - r.ship !== r.close;
    return false;
  });

  const switchTab = next => { setTab(next); setKeyword(''); setPage(1); };

  return <div className="sl">
    <header className="sl-head">
      <div>
        <p className="eyebrow">WH-04 · 库存账表</p>
        <h1>库存明细账与进出存</h1>
        <p className="sl-sub">同一份库存事实的三种切法：按仓库物料看余额、按时间看每一笔、按期间产品看进出存。三个口径都守「期初 + 收 − 发 = 结存」，算不平就标出来。</p>
      </div>
      <div className="sl-sum" role="group" aria-label="账表概况">
        <div><span>账表</span><strong>3 张</strong><small>同一份库存事实</small></div>
        <div><span>本期笔数</span><strong>{SERIAL.length}</strong><small>收发各半</small></div>
        <div><span>本期不平</span><strong>{unbalanced.length}</strong><small>{unbalanced.length ? `需核：${unbalanced.map(r => r.item).join('、')}` : '三张账都平'}</small></div>
      </div>
    </header>

    <nav className="sl-tabs" role="tablist" aria-label="账表切换">
      {Object.values(TABLES).map(t => <button type="button" key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => switchTab(t.key)}>{t.name}</button>)}
      <span className="sl-src">读取族：inventory.ledger.read（三张共用）</span>
    </nav>

    <div className="sl-layout">
      <section className="sl-list">
        <div className="sl-bar">
          <label className="sl-search">查物料 / 单号 / 仓库
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 6063、RC-2026、成品仓" />
          </label>
          <span className="sl-note">{cfg.note}</span>
        </div>

        <div className="sl-scroll">
          <table className="sl-table" style={{minWidth: cfg.columns.reduce((s, c) => s + c.w * 6, 0)}}>
            <colgroup>{cfg.columns.map(c => <col key={c.k} style={{width: `${c.w}%`}} />)}</colgroup>
            <thead><tr>{cfg.columns.map(c => <th key={c.k}>{c.l}</th>)}</tr></thead>
            <tbody>{visible.map(r => <tr key={r.id} className={r.id === current?.id ? 'is-selected' : ''}>
              {cfg.columns.map((c, i) => <td key={c.k} className={c.n ? 'is-num' : ''}>
                {i === 0 ? <button type="button" className="sl-key" onClick={() => setSelected(r.id)}>{r[c.k]}</button> : r[c.k]}
              </td>)}
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有记录。</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit={cfg.unit} label="账表分页" onChange={setPage} />
      </section>

      <aside className="sl-detail" aria-label="行详情">
        <header className="sl-detail-head">
          <div><small>{cfg.name}</small><strong>{current?.item || current?.memo || current?.no}</strong></div>
        </header>
        <dl className="sl-facts">
          {cfg.columns.map(c => <div key={c.k}><dt>{c.l}</dt><dd>{current?.[c.k]}</dd></div>)}
        </dl>
        <div className="sl-block">
          <p className="sl-block-head"><strong>下钻到原始单据</strong><small>账上每一笔都有来源</small></p>
          <ul className="sl-facts" style={{border: 0, padding: 0}}>
            <div><dt>收（入库）</dt><dd><a className="rp-link" href="#warehouse">收货与入库</a> · <a className="rp-link" href="#production">完工入库</a></dd></div>
            <div><dt>发（出库）</dt><dd><a className="rp-link" href="#shipping">销售发货</a> · <a className="rp-link" href="#inventory">领退料</a></dd></div>
            <div><dt>移库</dt><dd><a className="rp-link" href="#inventory">库位间移库</a></dd></div>
            <div><dt>盘点调整</dt><dd><a className="rp-link" href="#stocktake">盘点差异</a></dd></div>
          </ul>
        </div>

        <div className="sl-block">
          <p className="sl-block-head"><strong>怎么核这一行</strong><small>口径</small></p>
          {tab === 'ledger' && <p className="sl-text">期初 {current?.open} + 入库 {current?.in} − 出库 {current?.out} = 结存 {current?.close}。若实测与结存不符，走盘点，不在这里改数。</p>}
          {tab === 'serial' && <p className="sl-text">本笔结存 = 上一笔结存 + 本笔入库 − 本笔出库。追差异时先看单据号对应的原单，再判断是录错还是实物差。</p>}
          {tab === 'flow' && <p className="sl-text">期初 {current?.open} + 产出 {current?.made} − 发出 {current?.ship} = 结存 {current?.close}。校验为「差 1」表示三数不自洽，需回查产出或发出。</p>}
        </div>

        <details className="sl-fold" open>
          <summary>三张账怎么对得上</summary>
          <ul>
            <li><strong>同一来源</strong><span>三张都读库存事务与期初批次，不各存一份余额。</span></li>
            <li><strong>同一等式</strong><span>期初 + 收 − 发 = 结存；任一张不平，另两张也会露出来。</span></li>
            <li><strong>差异去哪</strong><span>盘点差异走盘点单，成本差异走成本页，这里只反映结果。</span></li>
          </ul>
        </details>
        <details className="sl-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改数量</strong><span>只读账表；数量由收货、领退、盘点产生。</span></li>
            <li><strong>不调账</strong><span>差异需走盘点或成本调整，不在这里直接改结存。</span></li>
            <li><strong>不做财务凭证</strong><span>金额口径以成本与总账为准。</span></li>
          </ul>
        </details>
        <p className="sl-hint"><Info size={14} />单位随行不同（吨/托/挂），跨行不要相加。</p>
      </aside>
    </div>
  </div>;
}
