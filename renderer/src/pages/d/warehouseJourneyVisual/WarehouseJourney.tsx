// @ts-nocheck — 视觉稿移植（九十五节）· 数据版接线（2026-12-09）
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../orderJourneyVisual/orderJourney.css';
import './warehouseAssist.css';
import '../qualityJourneyVisual/qualityJourney.css';

// 仓储与交付跟进：环节卡 + 办理明细 + 关联单据。
// 数据来源：GET /api/tnet/page/warehouseJourney → rows[]
//   rows[] = 型材号 × 部门(当仓库) 的在制结存：sku / productName / warehouseCode / warehouseName
//            finishedStock（kg，可负=欠料）/ pendingDelivery（待发 kg）/ deliveredQty（已发 kg）/ processCount
// **盘点与运输环节老库无数据源**（无盘点单表、无运输单表），这两个环节的办理明细显示空态并说明，
// 不用示意数据填充。设计版原来的批次/领料/发货/验收单号全是示意，
// 已全部替换为真实结存记录。
const API = '/api/tnet/page/warehouseJourney';

const STEP_DEFS = [
  {id: 'stock', number: '01', name: '库存查看', owner: '仓管员', href: '#inventory', action: '进入库存工作区',
    title: '查看成品库存', detail: '按型材号 + 工序部门看当前在制结存；负数=欠料，是账面欠，不是错数据。'},
  {id: 'count', number: '02', name: '库存盘点', owner: '盘点员', href: '#stocktake', action: '进入盘点工作区',
    title: '查看成品盘点', detail: '现有数据没有盘点单表（盘点单/盘点差异均无对应记录），本环节暂无可核对单据。'},
  {id: 'shipping', number: '03', name: '发货出库', owner: '发货员', href: '#shipping', action: '进入发货工作区',
    title: '查看发货单', detail: '待发量取自客户订单待发（按产品编码匹配），拟拣数量不等于已出库。'},
  {id: 'transport', number: '04', name: '运输交付', owner: '物流调度', href: '#transport-delivery', action: '进入运输工作区',
    title: '查看运输与签收', detail: '现有数据没有运输单/签收记录表，本环节暂无可核对单据。'},
];

const kg = v => (v === null || v === undefined ? null : Number((Number(v) / 1000).toFixed(2)));
const statusOf = r => (Number(r.finishedStock) < 0 ? '欠料' : '在库');
const toneOf = r => (Number(r.finishedStock) < 0 ? 'warning' : 'info');

export default function WarehouseJourney({onOpen, onBack}) {
  const [selected, setSelected] = useWorkspaceState('warehouse-journey-selected', 'stock');
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({total: 0, totalAll: 0, totalStockKg: 0, totalPendingKg: 0, negativeCount: 0});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('全部状态');
  const [page, setPage] = useState(1);
  const PAGE = 20;

  // 关键字与状态**下推到后端**：前端筛选只能筛当页，7,867 条结存里筛当页 20 条等于没筛。
  const load = useCallback(() => {
    setLoading(true); setErr('');
    const qs = new URLSearchParams({page: String(page), pageSize: String(PAGE)});
    if (keyword.trim()) qs.set('q', keyword.trim());
    if (status === '欠料') qs.set('negative', '1');
    if (status === '在库') qs.set('negative', '0');
    return fetch(`${API}?${qs}`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        setData(d.rows || []);
        setMeta({
          total: d.total || 0, totalAll: d.totalAll || 0,
          totalStockKg: d.totalStockKg || 0, totalPendingKg: d.totalPendingKg || 0,
          negativeCount: d.negativeCount || 0,
        });
      })
      .catch(e => setErr(String(e.message || e)))
      .finally(() => setLoading(false));
  }, [page, keyword, status]);

  useEffect(() => { load(); }, [load]);
  // 条件变化回到第 1 页，否则会停在超出范围的页码上显示空表
  useEffect(() => { setPage(1); }, [keyword, status]);

  const rows = useMemo(() => data.map(r => ({
    id: r.id,
    no: r.sku || '',
    type: '成品库存',
    object: `${r.productName || '—'} · ${r.warehouseName || r.warehouseCode || '—'}`,
    qty: r.finishedStock === null || r.finishedStock === undefined ? '—' : `${kg(r.finishedStock)} 吨`,
    state: statusOf(r),
    tone: toneOf(r),
    owner: r.warehouseName || '—',
    due: '—',
    pending: Number(r.pendingDelivery || 0),
    processCount: r.processCount,
    href: '#inventory',
  })), [data]);

  const stockRows = rows;
  const shipRows = rows.filter(r => r.pending > 0);

  const current = STEP_DEFS.find(s => s.id === selected) || STEP_DEFS[0];
  const detailRows = current.id === 'stock' ? stockRows : current.id === 'shipping' ? shipRows : [];
  // 合计用服务端全量（分页只加载 200 条，本地相加会把 7,867 条缩成 200 条）
  const totalStock = meta.totalStockKg;
  const totalPending = meta.totalPendingKg;

  const statusOptions = ['全部状态', '在库', '欠料'];
  // 后端已按关键字/状态在全量上过滤并分页，这里不再二次过滤（否则只会筛当页）
  const shown = rows;
  const pages = Math.max(1, Math.ceil(meta.total / PAGE));
  const go = href => { onOpen?.(href.slice(1)); window.location.hash = href; };

  return <main className="oj qj-ui">
    <header className="oj-header">
      <div>
        <p>仓储工作台 / 成品跟进</p>
        <h1>成品库存与交付跟进</h1>
        <span className="qj-header-state">
          <i className="qj-dot" data-tone="warning" />
          {loading ? '正在读取…' : `在制结存 ${meta.totalAll} 条 · 欠料 ${meta.negativeCount} 条`}
        </span>
      </div>
      <button type="button" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>

    <section className="oj-order" aria-label="成品概况">
      <div><span>结存记录</span><strong>{loading ? '…' : `${meta.totalAll} 条`}</strong><small>型材号 × 工序部门（全量）</small></div>
      <div><span>在制结存合计</span><strong>{loading ? '…' : `${kg(totalStock)} 吨`}</strong><small>含负数（欠料）</small></div>
      <div><span>待发合计</span><strong>{loading ? '…' : `${kg(totalPending)} 吨`}</strong><small>客户订单待发（按产品码匹配）</small></div>
      <div><span>运输交接</span><strong>—</strong><small>现有数据没有运输单</small></div>
    </section>

    <section className="oj-journey">
      <header>
        <div><h2>仓储与交付环节</h2><p>选择环节查看工作内容。</p></div>
        <span>库存 → 盘点 → 发货 → 运输</span>
      </header>
      <nav aria-label="仓储与交付环节">
        {STEP_DEFS.map(step => {
          const state = step.id === 'stock' ? '待核对' : step.id === 'shipping' ? '待拣配' : '无单据';
          return <button type="button" key={step.id} aria-pressed={current.id === step.id}
            onClick={() => setSelected(step.id)}>
            <b>{step.number}</b>
            <span><strong>{step.name}</strong><small>{step.owner}</small></span>
            <em>{state}</em>
          </button>;
        })}
      </nav>
    </section>

    <section id="warehouseJourney-detail" className="oj-detail qj-detail" aria-live="polite">
      <header className="qj-detail-head">
        <div><span className="qj-docno">在制结存 · {current.name}</span><h2>{current.title}</h2></div>
        <span className="qj-badge" data-tone={detailRows.length ? 'info' : 'warning'}>
          {detailRows.length ? `${detailRows.length} 条` : '无单据'}
        </span>
      </header>
      <dl className="qj-head-meta">
        <div><dt>责任岗位</dt><dd>{current.owner}</dd></div>
        <div><dt>要求完成</dt><dd>—</dd></div>
        <div><dt>来源环节</dt><dd>{current.number} {current.name}</dd></div>
      </dl>
      <dl className="qj-fieldgrid">
        <div><dt>当前查看岗位</dt><dd>{current.owner}</dd></div>
        <div><dt>数据说明</dt><dd>{current.detail}</dd></div>
      </dl>

      <div className="qj-table-head"><h3>办理明细</h3><span>本页 {detailRows.length} 条 · 共 {meta.total} 条</span></div>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>单据号</th><th>对象</th><th>数量</th><th>状态</th><th>责任岗位</th><th>操作</th></tr></thead>
          <tbody>{detailRows.map(r => <tr key={r.id}>
            <td data-label="单据号"><strong>{r.no}</strong></td>
            <td data-label="对象">{r.object}</td>
            <td data-label="数量">{r.qty}</td>
            <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td>
            <td data-label="责任岗位">{r.owner}</td>
            <td data-label="操作"><button type="button" className="qj-link" onClick={() => go(r.href)}>打开 →</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!loading && !detailRows.length && <p className="qj-empty">
        {err ? `读取失败：${err}` : current.id === 'count' || current.id === 'transport'
          ? '本环节在现有数据里没有单据（无盘点单、无运输/签收表），不是筛选掉了。'
          : '当前环节没有记录。'}
      </p>}
      <p className="qj-hint">负结存=欠料：账面欠料不是错数据，是工序领料多于入库；拟拣≠已出库，未签收前交付未完成。</p>
      <Pager page={page} pages={pages} onChange={setPage} total={meta.total} size={PAGE} label="办理明细分页" />
      <footer className="qj-actions">
        <button type="button" className="qj-primary" onClick={() => go(current.href)}>{current.action} →</button>
      </footer>
    </section>

    <section className="qj-related" aria-label="关联单据">
      <header className="qj-related-head">
        <div><h2>关联单据</h2><span>本页 {shown.length} 条 · 共 {meta.total} 条</span></div>
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('mes-chat-open', {detail: 'warehouse'}))}>打开仓储协作群</button>
      </header>
      <div className="qj-filter">
        <label>单号／对象<input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="输入型材号或仓库" /></label>
        <label>状态<select value={status} onChange={e => setStatus(e.target.value)}>{statusOptions.map(t => <option key={t}>{t}</option>)}</select></label>
        <button type="button" onClick={() => { setKeyword(''); setStatus('全部状态'); }}>重置</button>
      </div>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>单据号</th><th>类型</th><th>对象</th><th>数量</th><th>状态</th><th>责任岗位</th><th>交期</th><th>操作</th></tr></thead>
          <tbody>{shown.map(r => <tr key={`rel-${r.id}`}>
            <td data-label="单据号"><strong>{r.no}</strong></td>
            <td data-label="类型">{r.type}</td>
            <td data-label="对象">{r.object}</td>
            <td data-label="数量">{r.qty}</td>
            <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td>
            <td data-label="责任岗位">{r.owner}</td>
            <td data-label="交期">{r.due}</td>
            <td data-label="操作"><button type="button" className="qj-link" onClick={() => go(r.href)}>打开 →</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!loading && shown.length === 0 && <p className="qj-empty">
        当前条件下没有关联单据。<button type="button" onClick={() => { setKeyword(''); setStatus('全部状态'); }}>清除条件</button>后查看全部 {meta.totalAll} 条。
      </p>}
      <Pager page={page} pages={pages} onChange={setPage} total={meta.total} size={PAGE} label="关联单据分页" />
    </section>
  </main>;
}
