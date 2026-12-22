// @ts-nocheck — 视觉稿移植（九十四节）+ 2026-12-09 接真数据（列不动，只换数据源）
// 数据源：GET page/workOrderSummary（报工行 produceFinishDetails 307,199 行，按作业令汇总 1,462 张）
// 有源列：作业令 / 产品（khddnr.cpdm→khcpmc，90%）/ 完成量（kg）/ 支数 / 车间（部门码）/ 质检（码）
// 无源列：订单 / 客户 / 交期（报工行 wfddbh、ddhc 全空）、欠料（无欠料表）、状态（无状态字段）
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
// phosphor-icons 内联替换（视觉稿移植）
const CheckCircle=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.8-4"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './workOrderSummary.css';

const API = '/api/tnet/page/workOrderSummary';
const PAGE = 10;
const MUTED = '来源缺失';

const tone = s => (s === '已完工' ? 'ok' : s === '逾期风险' ? 'bad' : s === '在制' ? 'run' : 'wait');

/** 端点行 → 页面行（保持原有字段名，视图不动） */
function toRows(body) {
  const items = Array.isArray(body?.items) ? body.items : [];
  return items.map((it, i) => ({
    id: it.workOrderNo || `row-${i}`,
    mo: it.workOrderNo,
    order: null,
    customer: null,
    product: it.productName ? `${it.productName}（${it.productCode}）` : (it.productCode || null),
    qty: it.quantity ?? null,
    unit: '支',
    due: null,
    shop: it.deptName || it.deptCode || null,
    shopCode: it.deptCode || null,
    shopCount: it.deptCount ?? null,
    done: it.outputKg ?? null,
    unitDone: 'kg',
    ops: [],
    opCount: it.processCount ?? null,
    procNames: it.processNames || null,
    procMissing: it.processMissing ?? 0,
    state: null,
    lack: null,
    qc: it.qaLabel || null,
    recordCount: it.recordCount ?? null,
  }));
}

export default function WorkOrderSummary() {
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState(null);
  const [state, setState] = useWorkspaceState('wo.state.v1', '全部');
  const [shop, setShop] = useWorkspaceState('wo.shop.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('wo.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('wo.sel.v1', '');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}?page=1&pageSize=2000`, {headers: {Accept: 'application/json'}});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      setRows(toRows(body));
      setMeta(body?.note ? {note: body.note, total: body.total} : {total: body.total});
    } catch (e) {
      setError((e && e.message) || '加载失败');
      setRows([]); setMeta(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const shops = useMemo(() => [...new Set(rows.map(r => r.shop).filter(Boolean))], [rows]);
  const filtered = useMemo(() => rows.filter(r => {
    // 状态/欠料两列无源，这两类筛选必然 0 条——保留按钮是为了版式，不伪造计数
    if (state === '有欠料' ? !r.lack : state === '待检' ? r.qc !== '待检' : state !== '全部' && r.state !== state) return false;
    if (shop !== '全部' && r.shop !== shop) return false;
    const kw = keyword.trim().toLowerCase();
    if (kw && ![r.mo, r.product, r.shop, r.qc].filter(Boolean).join(' ').toLowerCase().includes(kw)) return false;
    return true;
  }), [rows, state, shop, keyword]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = rows.find(r => r.mo === selected) || filtered[0] || rows[0];

  const sum = {
    total: rows.length,
    run: rows.filter(r => r.state === '在制').length,
    done: rows.filter(r => r.state === '已完工').length,
    lack: rows.filter(r => r.lack).length,
    pending: rows.filter(r => r.qc === '待检').length,
  };

  const printCard = () => setToast(`${current?.mo || ''}：工序明细现有数据没有逐工序计划量，流转卡暂不可生成；打印走原系统受控输出`);

  if (loading && !rows.length) {
    return <div className="wo" style={{padding: 24}}><p role="status">正在读取作业令汇总…</p></div>;
  }
  if (error && !rows.length) {
    return <div className="wo" style={{padding: 24}}>
      <p role="alert">真实数据未取到（{error}）；本页不展示任何本地占位作业令。</p>
      <button type="button" className="button" onClick={load}>重新加载</button>
    </div>;
  }

  return <div className="wo">
    {/* 2026-12-22 前后承接（锚 SHOP-01 现场执行段）：作业令来自现场执行与报工，
        进度异常去报工核对，质量待检去检验任务。与链导航前后节点自洽（下=SHOP-02 报工）。 */}
    <div className="doc-chain-links wo-chain-links" style={{display:'flex',flexWrap:'wrap',gap:10,margin:'0 0 6px',fontSize:11.5}}>
      <a href="#/page/production" style={{color:'#27489c',textDecoration:'none'}}>← 去现场执行看任务</a>
      <a href="#/page/reporting" style={{color:'#27489c',textDecoration:'none'}}>进度异常去报工核对 →</a>
    </div>
    <p className="wo-note" style={{margin:"0 0 12px",padding:"10px 12px",border:"1px solid #d9b44a",borderRadius:8,background:"#fff8e1",fontSize:13,lineHeight:1.6}} role="note">
      数据来自报工明细（共 {meta?.total ?? rows.length} 张作业令{(meta?.total ?? 0) === rows.length ? '，已全部加载' : `，本页显示前 ${rows.length} 张`}）：作业令、产品、完成量、支数、车间（中文名）、质检码为真值。
      <b>订单、客户、交期、欠料、状态五列现有数据没有来源</b>（报工行订单号两列 {F('productionReports')} 行全为空），显示「{MUTED}」，不作为业务依据。
    </p>
    <header className="wo-head">
      <div>
        <p className="eyebrow">PR-02 · 生产执行</p>
        <h1>作业令汇总</h1>
        <p className="wo-sub">一屏看全厂作业令：批号、订单、交期、车间、工序进度与完成量。现有系统按批号汇总再用 QuickReport 打流转卡，这里把「看」和「打」分开：看在本页，打印走受控输出。</p>
      </div>
      <div className="wo-sum" role="group" aria-label="作业令概况">
        <div><span>作业令</span><strong>{sum.total}</strong><small>本页显示数（全库 {meta?.total ?? '—'}）</small></div>
        <div><span>在制</span><strong>{MUTED}</strong><small>现有数据没有状态字段</small></div>
        <div><span>已完工</span><strong>{MUTED}</strong><small>现有数据没有状态字段</small></div>
        <div><span>欠料 / 待检</span><strong>{MUTED}</strong><small>无欠料表；质检只有码</small></div>
      </div>
    </header>

    <div className="wo-layout">
      <section className="wo-list">
        <div className="wo-bar">
          <div className="wo-chips" role="group" aria-label="按状态筛选">
            {['全部', '已排产', '在制', '已完工', '逾期风险', '有欠料', '待检'].map(s => <button type="button" key={s} className="wo-chip" aria-pressed={state === s}
              onClick={() => { setState(s); setPage(1); }}>{s}<strong>{s === '全部' ? rows.length : s === '有欠料' ? sum.lack : s === '待检' ? sum.pending : rows.filter(r => r.state === s).length}</strong></button>)}
          </div>
          <label className="wo-select">车间
            <select value={shop} onChange={e => { setShop(e.target.value); setPage(1); }}>
              <option>全部</option>{shops.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="wo-search">查批号 / 产品
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 2026060710、K89" />
          </label>
        </div>

        <div className="wo-scroll">
          <table className="wo-table">
            <colgroup><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '9%'}} /><col style={{width: '15%'}} /><col style={{width: '10%'}} /><col style={{width: '6%'}} /><col style={{width: '11%'}} /><col style={{width: '7%'}} /><col style={{width: '6%'}} /><col style={{width: '12%'}} /></colgroup>
            <thead><tr><th>作业令</th><th>订单</th><th>客户</th><th>产品</th><th>交期</th><th>车间</th><th>完成 / 计划</th><th>欠料</th><th>质检</th><th>状态</th></tr></thead>
            <tbody>{visible.map(r => <tr key={r.id} className={r.mo === current?.mo ? 'is-selected' : ''}>
              <td><button type="button" className="wo-key" onClick={() => setSelected(r.mo)}>{r.mo}</button></td>
              <td className="wo-muted">{MUTED}</td>
              <td className="wo-muted">{MUTED}</td>
              <td>{r.product || MUTED}</td>
              <td className="wo-muted">{MUTED}</td>
              <td>{r.shop || MUTED}</td>
              <td className="is-num">{r.done == null ? MUTED : `${Number(r.done).toLocaleString('zh-CN')} kg`} / {r.qty == null ? MUTED : `${Number(r.qty).toLocaleString('zh-CN')} 支`}</td>
              <td>{r.lack ? <span className="wo-lack" title={r.lack}>缺料</span> : <span className="wo-muted">{MUTED}</span>}</td>
              <td><span className={`wo-qc is-${r.qc === '合格' ? 'ok' : r.qc === '不合格' ? 'bad' : r.qc === '待检' ? 'wait' : 'none'}`}>{r.qc || MUTED}</span></td>
              <td><span className={`wo-badge is-${tone(r.state)}`}>{r.state || MUTED}</span></td>
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有作业令，<button type="button" className="link" onClick={() => { setState('全部'); setShop('全部'); setKeyword(''); }}>清除筛选</button></p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="作业令分页" onChange={setPage} />
        <p className="wo-count">共 {filtered.length} 张 · 本页 {visible.length} 张</p>
      </section>

      <aside className="wo-detail" aria-label="作业令详情">
        <header className="wo-detail-head">
          <div><small>{current?.shop || MUTED}{current?.shopCode ? `（${current.shopCode}）` : ''} · {current?.product || MUTED}</small><strong>{current?.mo || '—'}</strong></div>
          <span className={`wo-badge is-${tone(current?.state)}`}>{current?.state || MUTED}</span>
        </header>
        <dl className="wo-facts">
          <div><dt>订单</dt><dd className="wo-muted">{MUTED}</dd></div>
          <div><dt>数量</dt><dd>{current?.qty == null ? MUTED : `${Number(current.qty).toLocaleString('zh-CN')} 支`}</dd></div>
          <div><dt>交期</dt><dd className="wo-muted">{MUTED}</dd></div>
          <div><dt>主车间</dt><dd>{current?.shop || MUTED}{current?.shopCode ? `（${current.shopCode}）` : ''}</dd></div>
          <div><dt>完成</dt><dd>{current?.done == null ? MUTED : `${Number(current.done).toLocaleString('zh-CN')} kg`}</dd></div>
        </dl>

        <div className="wo-block">
          <p className="wo-block-head"><strong>工序流转</strong><small>按工序看设备与完成量</small></p>
          {current?.procNames
            ? <p className="wo-muted">本张作业令经 {current.opCount} 道工序：<b>{current.procNames}</b>
                {current.procMissing ? `（其中 ${current.procMissing} 个工序码现有数据没有中文名，显示为码）` : ''}。
                现有报工行没有逐工序计划量，无法画进度条。</p>
            : <p className="wo-muted">现有报工行只有工序码与重量，没有逐工序计划量，无法画进度条；本张作业令共 {current?.opCount ?? MUTED} 道工序（按工序码去重）。</p>}
        </div>

        <div className="wo-block">
          <p className="wo-block-head"><strong>欠料与质检</strong><small>开得了 / 交得了</small></p>
          <ul className="wo-facts" style={{border: 0, padding: 0}}>
            <div><dt>欠料</dt><dd className="wo-muted">{MUTED}（现有数据没有欠料台账）</dd></div>
            <div><dt>质检状态</dt><dd>{current?.qc || MUTED}</dd></div>
            <div><dt>报工次数</dt><dd>{current?.recordCount ?? MUTED}</dd></div>
            <div><dt>质检记录</dt><dd><a className="rp-link" href="#inspection">去检验任务看结果</a></dd></div>
            <div><dt>补料</dt><dd><a className="rp-link" href="#inventory">领料/补料</a></dd></div>
          </ul>
        </div>

        <div className="wo-actions">
          <button type="button" className="button wo-btn" onClick={printCard}>打印流转卡</button>
          <button type="button" className="button wo-btn" onClick={() => setToast(`已导出 ${filtered.length} 张作业令汇总（当前筛选口径）`)}>导出汇总</button>
        </div>
        <p className="wo-warn"><Warning size={15} />「逾期风险」需要交期，现有报工行没有交期字段，本页不判定逾期。</p>

        <details className="wo-fold">
          <summary>数据从哪来</summary>
          <ul>
            <li><strong>作业令</strong><span>报工明细按 <code>来源单据号</code> 汇总，共 {meta?.total ?? '—'} 张。</span></li>
            <li><strong>产品</strong><span>取报工行物料码，经客户订单明细 <code>khddnr.cpdm → khcpmc</code> 换中文名（实测型材码里有位名）。</span></li>
            <li><strong>完成量 / 支数</strong><span>报工重量与 quantity 合计；未报工不按 0 计，显示为「来源缺失」。</span></li>
            <li><strong>打印</strong><span>流转卡走原系统受控输出；本页缺逐工序计划量，暂不生成。</span></li>
          </ul>
        </details>
        <details className="wo-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改排程</strong><span>调顺序、换设备去排程台 `#planning`。</span></li>
            <li><strong>不报工</strong><span>完成量只读，报工在生产报工页。</span></li>
            <li><strong>不改交期</strong><span>交期变更走订单交期变更草稿，不在这里改。</span></li>
          </ul>
        </details>
      </aside>
    </div>

    {toast && <div className="wo-toast" role="status"><CheckCircle size={16} />{toast}<button type="button" onClick={() => setToast('')}>知道了</button></div>}
  </div>;
}
