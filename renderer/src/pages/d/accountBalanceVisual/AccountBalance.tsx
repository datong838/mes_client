// @ts-nocheck — 视觉稿移植（客户往来余额台账，2026-12-10 新增）
/**
 * 客户往来余额台账（老库 temp_yfkqc，844 行 / 136 客户 / 余额 6,373.18 万）
 *
 * 数据来源：GET /api/tnet/page/account-balance
 *   · 汇总：?view=summary&page=&pageSize=&keyword=&direction=  → 按客户聚合计
 *   · 明细：?view=detail  &page=&pageSize=&keyword=&direction=  → 单据级（844 行本身就是单据级）
 *
 * 口径（必须先说清，否则数字会被误读成「实时欠款」）：
 *   · 台账期间 **2024-12-23 ~ 2025-09-09**，不是实时余额；本系统里没有更新于该区间之后的余额源
 *   · 另一张 `yfkqcye`（90 客户 / 账面余额 933.09 万）的 wjsye（未结算）、ykpje（已开票）
 *     **90 行全 0 / 全空**，是废字段；拿它算「调整额」得到的是假数，所以本页不用它
 *   · direction 是原库方向：贷 / 借 / 平，不做正负号改写、不合并成"应收"
 *   · 三金额字段（余额 / 开票 / 付款）在 temp_yfkqc 里 100% 填充，这是全库唯一可信的余额台账
 *   · 本页只读，不产生任何核销、冲账或对账动作
 */
import React, {useCallback, useEffect, useState} from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
// 2026-12-22 前后承接链入口样式（全站 .doc-chain-links 范式，与现货平衡页同参）。
const CHAIN_CSS = '.rp-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 6px;font-size:11.5px}.rp-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}.rp-chain-links a:hover{text-decoration:underline}@media(max-width:820px){.rp-chain-links a{white-space:normal}}';

const API = '/api/tnet/page/account-balance';
const PAGE_SIZE = 20;

const money = (v) => (v === null || v === undefined ? '—'
  : Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2}));
const wan = (v) => (v === null || v === undefined ? '—' : (Number(v) / 10000).toFixed(2));
const num = (v) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('zh-CN'));

const DIRECTIONS = ['', '贷', '借', '平'];
const DIR_LABEL = {'': '全部方向', 贷: '贷方', 借: '借方', 平: '已平衡'};

export default function AccountBalance() {
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const [view, setView] = useWorkspaceState('ab.view.v1', 'summary'); // summary | detail
  const [kw, setKw] = useState('');
  const [kwApplied, setKwApplied] = useWorkspaceState('ab.kw.v1', '');
  const [dir, setDir] = useWorkspaceState('ab.dir.v1', '');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState('');

  const load = useCallback(() => {
    setLoading(true); setErr('');
    const qs = new URLSearchParams({view, page: String(page), pageSize: String(PAGE_SIZE)});
    if (kwApplied.trim()) qs.set('keyword', kwApplied.trim());
    if (dir) qs.set('direction', dir);
    return fetch(`${API}?${qs}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        setItems(d.items || []);
        setTotal(Number(d.total || 0));
        setSummary(d.summary || null);
        setNote(d.note || '');
      })
      .catch((e) => setErr(String(e.message || e)))
      .finally(() => setLoading(false));
  }, [view, page, kwApplied, dir]);

  useEffect(() => { load(); }, [load]);
  // 2026-12-22 前后承接链样式惰性注入（模块级不碰 document）
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CHAIN_CSS;
    document.head.append(el);
    return () => el.remove();
  }, []);
  // 条件变了回第 1 页，否则会停在越界页码上显示空表
  useEffect(() => { setPage(1); }, [view, kwApplied, dir]);

  const pages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE));
  const current = view === 'summary'
    ? items.find((x) => x.customerCode === selected) || items[0] || null
    : items.find((x) => x.billNo === selected) || items[0] || null;

  const submitKeyword = (event) => {
    event.preventDefault();
    setPage(1);
    setKwApplied(kw.trim());
  };

  return <div className="rp">
    {/* 2026-12-22 前后承接（往来余额锚 FIN-02 发票账款段，台账只读）：票核对去发票与结算单核对，
        催收与收款确认去实际收付。与链导航前后节点自洽（上=结算来源 FIN-01，下=实际收付 FIN-04）。 */}
    <div className="doc-chain-links rp-chain-links">
      <a href="#/page/invoice-match">← 去发票与结算单核对</a>
      <a href="#/page/payments">收款确认去实际收付 →</a>
    </div>
    <header className="rp-head">
      <div>
        <p className="eyebrow">往来余额</p>
        <h1>客户往来余额台账</h1>
        <p className="rp-sub">
          现有 <b>应付余额</b> {L('temp_yfkqc')} 条往来记录、{L('yfkqcye')} 个客户，余额合计 <b>{wan(summary?.balanceTotal)} 万元</b>。
          台账期间 <b>2024-12-23 ~ 2025-09-09</b>，<b>不是实时余额</b>——系统里没有更晚的余额源，
          所以本页按台账口径展示，不做「当前欠款」的推断。
        </p>
      </div>
      <div className="rp-sum" role="group" aria-label="往来余额总览">
        <div><span>客户数</span><strong>{num(summary?.customers)}</strong><small>去重客户码（全量）</small></div>
        <div><span>往来笔数</span><strong>{num(summary?.bills)}</strong><small>单据级记录</small></div>
        <div><span>余额合计</span><strong>{wan(summary?.balanceTotal)} 万</strong><small>按现有台账金额</small></div>
        <div><span>已付款</span><strong>{wan(summary?.paidTotal)} 万</strong><small>按现有台账金额</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="视图">
        <button type="button" className="rp-chip" aria-pressed={view === 'summary'}
          onClick={() => { setView('summary'); setSelected(''); }}>
          按客户汇总<strong>{num(summary?.customers)}</strong>
        </button>
        <button type="button" className="rp-chip" aria-pressed={view === 'detail'}
          onClick={() => { setView('detail'); setSelected(''); }}>
          往来明细<strong>{num(summary?.bills)}</strong>
        </button>
      </div>

      <form className="rp-chips" onSubmit={submitKeyword} role="search">
        <input value={kw} onChange={(e) => setKw(e.target.value)}
          placeholder="客户码或客户名" aria-label="按客户搜索"
          style={{fontSize: 11.5, padding: '3px 9px', border: '1px solid #e0e8f4', borderRadius: 13, minWidth: 150}} />
        <button type="submit" className="rp-chip">搜索</button>
        {DIRECTIONS.map((d) => <button key={d || 'all'} type="button" className="rp-chip"
          aria-pressed={dir === d} onClick={() => setDir(d)}>{DIR_LABEL[d]}</button>)}
      </form>

      <span className="rp-muted">
        第 {page} / {pages} 页，每页 {PAGE_SIZE} 条；方向为台账登记值（贷/借/平），不改写成应收应付。
      </span>
    </div>

    {summary?.byDirection?.length ? <div className="rp-bar">
      <span className="rp-muted">按方向分布（全库，不受分页影响）：</span>
      {summary.byDirection.map((x) => <span key={x.direction} className="rp-chip" aria-disabled="true">
        {x.direction || '（空）'} {num(x.count)} 笔 · {wan(x.balance)} 万
      </span>)}
    </div> : null}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {view === 'summary' ? (
            <table className="rp-table">
              <colgroup><col style={{width: '12%'}} /><col style={{width: '26%'}} /><col style={{width: '8%'}} />
                <col style={{width: '16%'}} /><col style={{width: '14%'}} /><col style={{width: '14%'}} /><col style={{width: '10%'}} /></colgroup>
              <thead><tr><th>客户码</th><th>客户名称</th><th>笔数</th><th>余额（元）</th><th>已开票</th><th>已付款</th><th>方向</th></tr></thead>
              <tbody>
                {items.map((x) => <tr key={x.customerCode}
                  className={current && x.customerCode === current.customerCode ? 'is-selected' : ''}>
                  <td><button type="button" className="rp-key" onClick={() => setSelected(x.customerCode)}>{x.customerCode || '—'}</button></td>
                  <td>{x.customerName || '—'}</td>
                  <td className="is-num">{num(x.billCount)}</td>
                  <td className="is-num">{money(x.balance)}</td>
                  <td className="is-num">{money(x.invoiceAmount)}</td>
                  <td className="is-num">{money(x.paidAmount)}</td>
                  <td>{(x.directions || []).join('/') || '—'}</td>
                </tr>)}
              </tbody>
            </table>
          ) : (
            <table className="rp-table">
              <colgroup><col style={{width: '14%'}} /><col style={{width: '11%'}} /><col style={{width: '24%'}} />
                <col style={{width: '14%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '8%'}} /></colgroup>
              <thead><tr><th>单据号</th><th>发生日</th><th>客户</th><th>余额（元）</th><th>已开票</th><th>已付款</th><th>方向</th></tr></thead>
              <tbody>
                {items.map((x, i) => <tr key={`${x.billNo || 'nobill'}-${x.customerCode}-${i}`}
                  className={current && current.billNo === x.billNo && current.customerCode === x.customerCode ? 'is-selected' : ''}>
                  <td><button type="button" className="rp-key" onClick={() => setSelected(x.billNo)}>{x.billNo || '（无单据号）'}</button></td>
                  <td>{x.billDate || '—'}</td>
                  <td>{x.customerName || x.customerCode || '—'}</td>
                  <td className="is-num">{money(x.balance)}</td>
                  <td className="is-num">{money(x.invoiceAmount)}</td>
                  <td className="is-num">{money(x.paidAmount)}</td>
                  <td>{x.direction || '—'}</td>
                </tr>)}
              </tbody>
            </table>
          )}
          {loading && <p className="empty-state">正在读取往来余额…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !items.length && <p className="empty-state">
            当前条件下没有往来记录{kwApplied || dir ? '，换个客户或方向再试' : ''}。
          </p>}
        </div>
        <div className="rp-bar">
          <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>上一页</button>
          <span className="rp-muted">第 {page} / {pages} 页 · 共 {num(total)} {view === 'summary' ? '个客户' : '笔'}</span>
          <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages}>下一页</button>
        </div>
      </section>

      <aside className="rp-detail">
        {!current ? <p className="empty-state">左侧选一个客户或一笔往来查看详情。</p> : view === 'summary' ? <>
          <div className="rp-detail-head">
            <div>
              <p className="eyebrow">{current.customerCode || '—'}</p>
              <h2>{current.customerName || '（无客户名）'}</h2>
            </div>
            <span className="rp-muted">{(current.directions || []).join(' / ') || '—'}</span>
          </div>
          <div className="rp-facts">
            <div><span>往来笔数</span><strong>{num(current.billCount)} 笔</strong></div>
            <div><span>余额合计</span><strong>{money(current.balance)} 元</strong></div>
            <div><span>已开票</span><strong>{money(current.invoiceAmount)} 元</strong></div>
            <div><span>已付款</span><strong>{money(current.paidAmount)} 元</strong></div>
            <div><span>最早发生</span><strong>{current.firstDate || '—'}</strong></div>
            <div><span>最晚发生</span><strong>{current.lastDate || '—'}</strong></div>
          </div>
          <div className="rp-block">
            <p className="rp-block-head">口径说明</p>
            <p className="rp-muted">
              余额是该客户在本台账期间内各笔往来记录的合计，按台账方向（贷/借/平）记账，未做正负号改写。
              「已开票 − 已付款 ≠ 余额」是正常的：三者是台账上的三个独立金额列，不是会计恒等式。
            </p>
          </div>
        </> : <>
          <div className="rp-detail-head">
            <div>
              <p className="eyebrow">{current.billDate || '—'}</p>
              <h2>{current.billNo || '（无单据号）'}</h2>
            </div>
            <span className="rp-muted">方向 {current.direction || '—'}</span>
          </div>
          <div className="rp-facts">
            <div><span>客户</span><strong>{current.customerName || current.customerCode || '—'}</strong></div>
            <div><span>客户码</span><strong>{current.customerCode || '—'}</strong></div>
            <div><span>余额</span><strong>{money(current.balance)} 元</strong></div>
            <div><span>已开票</span><strong>{money(current.invoiceAmount)} 元</strong></div>
            <div><span>已付款</span><strong>{money(current.paidAmount)} 元</strong></div>
            <div><span>结算方式</span><strong>{current.settleMethod || '—'}</strong></div>
            <div><span>备注</span><strong>{current.note || '—'}</strong></div>
          </div>
          <div className="rp-block">
            <p className="rp-block-head">这笔记录能证明什么</p>
            <p className="rp-muted">
              这是现有往来台账上的一笔原始记录（发生日 / 方向 / 三个金额）。它<b>不是</b>核销单、也不是收付款凭证，
              本页不据此写任何核销或冲账动作。
            </p>
          </div>
        </>}
        {note ? <div className="rp-block">
          <p className="rp-block-head">接口口径备注（后端原文）</p>
          <p className="rp-muted">{note}</p>
        </div> : null}
      </aside>
    </div>
  </div>;
}
