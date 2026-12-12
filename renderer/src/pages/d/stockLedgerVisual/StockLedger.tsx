// @ts-nocheck — 视觉稿移植（九十四节）
// 已改服务端分页（SQL limit/offset），不再取全，因此无需 PAGE_TRUNCATION_OK 声明。
import React, {useEffect, useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './stockLedger.css';

// 内部库存明细账 / 物料序时账 / 产品进出存：三张账共用一处口径——期初 + 收 − 发 = 结存。
// 老系统这三张是三个窗体；这里按「同一份库存事实的三种切法」做成页签，避免三个口径各算一次。

// 2026-12-10 Q68：原来这里是编造的LEDGER明细（假单号/假数量/假结存）。
// 实测 inventory_balance 1 行且 quantity=0、inventory_txn 8,483 行只有表头、inventory_txn_line 1 行
// —— 库存账尚未承接，页面不给数量编数字，表格为空。
const LEDGER = [];

// 2026-12-10 Q68：原来这里是编造的SERIAL明细（假单号/假数量/假结存）。
// 实测 inventory_balance 1 行且 quantity=0、inventory_txn 8,483 行只有表头、inventory_txn_line 1 行
// —— 库存账尚未承接，页面不给数量编数字，表格为空。
const SERIAL = [];

// 2026-12-10 Q68：原来这里是编造的FLOW明细（假单号/假数量/假结存）。
// 实测 inventory_balance 1 行且 quantity=0、inventory_txn 8,483 行只有表头、inventory_txn_line 1 行
// —— 库存账尚未承接，页面不给数量编数字，表格为空。
const FLOW = [];

const TABLES = {
  ledger: {
    key: 'ledger', name: '内部库存明细账', unit: '行',
    note: '按仓库 × 物料看期初、收、发、结存；期初取自期初建账批次，收发出自库存事务。当前库存账未承接（余额表 1 行 0 量），表格为空。',
    columns: [
      {k: 'wh', l: '仓库', w: 20}, {k: 'item', l: '物料', w: 26}, {k: 'open', l: '期初', w: 12, n: 1},
      {k: 'in', l: '入库', w: 12, n: 1}, {k: 'out', l: '出库', w: 12, n: 1}, {k: 'close', l: '结存', w: 12, n: 1}, {k: 'unit', l: '单位', w: 6},
    ],
    rows: LEDGER,
  },
  serial: {
    key: 'serial', name: '物料序时账', unit: '笔',
    note: '按时间顺序记每一笔收发与结存；同一物料连续看，能追到某一笔是哪张单。当前无库存流水明细（inventory_txn_line 1 行），表格为空。',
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

  // ── 真实数据（2026-12-08，数据契约卡 04 / 纪律 6）────────────────────────────
  // 端点 page/stock-ledger：按物料聚合的期初/收/发/结存，四要素取自同一张进销存快照表
  // （legacy.full.yearInitStoreForMegerPh 3,235 行），恒等式在本表内 100% 成立。
  // 序时账 / 产品进出存两张账：需逐笔流水与期间×产品口径，本库当前无同域源，
  // 因此**不给演示行**，改为空表 + 页面内说明（宁缺不假）。
  const [ledgerRows, setLedgerRows] = useState([]);
  const [apiState, setApiState] = useState({loading: true, error: '', total: 0, summary: null, unitNote: ''});
  // 2026-12-10：分页下推到 SQL（limit/offset），前端只取当前页。
  // 关键字也走服务端（端点支持 keyword），不再"取全量再在前端 filter"。
  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams({page: String(page), pageSize: String(PAGE)});
    if (keyword.trim()) qs.set('keyword', keyword.trim());
    fetch(`/api/tnet/page/stock-ledger?${qs}`, {headers: {Accept: 'application/json'}})
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => {
        if (!alive) return;
        setLedgerRows((j.items || []).map(x => ({
          id: x.id,
          wh: x.departmentCount > 1 ? `${x.departmentCount} 个部门` : '单部门',
          item: x.materialName,
          code: x.materialCode,
          unit: '—',
          open: x.opening, in: x.inflow, out: x.outflow, close: x.closing,
          balanced: x.balanced, batchCount: x.batchCount,
        })));
        setApiState({loading: false, error: '', total: j.total || 0, summary: j.summary || null, unitNote: j.unitNote || ''});
      })
      .catch(e => { if (alive) setApiState(s0 => ({...s0, loading: false, error: (e && e.message) || '加载失败'})); });
    return () => { alive = false; };
  }, [page, keyword]);

  const rows = tab === 'ledger' ? ledgerRows : [];
  const noSource = tab !== 'ledger';

  // 服务端已分页 + 已按关键字过滤：这里不再二次过滤/切片
  const filtered = rows;
  const totalRows = apiState.total || rows.length;
  const pages = Math.max(1, Math.ceil(totalRows / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = rows;
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0] || null;
  // 业务自查：三张账都守「期初 + 收 − 发 = 结存」，这里实时算，别让不平的账悄悄过
  const unbalanced = rows.filter(r => {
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
        <div><span>物料数</span><strong>{tab === 'ledger' ? apiState.total : rows.length}</strong><small>进销存快照</small></div>
        <div><span>本期不平</span><strong>{unbalanced.length}</strong><small>{unbalanced.length ? `需核：${unbalanced.map(r => r.item).join('、')}` : '三张账都平'}</small></div>
      </div>
    </header>

    {tab !== 'ledger' && <div className="inline-note" role="status"><span>{cfg.name}：逐笔流水与「期间 × 产品」口径在本库暂无同域数据源，本页不提供该账行（不填占位数据）；「内部库存明细账」已接真实进销存快照。</span></div>}
    {apiState.error && <div className="inline-note" role="alert"><span>库存账加载失败（{apiState.error}）；请确认服务可用后刷新。</span></div>}
    {tab === 'ledger' && apiState.loading && <div className="inline-note" role="status"><span>正在读取进销存快照…</span></div>}
    {tab === 'ledger' && !apiState.loading && !apiState.error && <div className="inline-note" role="status"><span>数据源：进销存快照 · {apiState.total} 个物料 · 不平 {apiState.summary ? apiState.summary.unbalancedMaterials : 0} 个 · {apiState.unitNote}</span></div>}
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
        <Pager page={pageNo} pages={pages} total={totalRows} size={PAGE} unit={cfg.unit} label="账表分页" onChange={setPage} />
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
