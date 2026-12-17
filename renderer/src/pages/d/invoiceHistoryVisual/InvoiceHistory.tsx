// @ts-nocheck — 视觉稿移植（九十五节）；2026-12-10 接真数据
/**
 * 发票记录与后续处理 —— 数据来自 /api/tnet/page/invoiceHistory（10,174 张发票）
 *
 * 真实可用：发票号 / 金额 / 行数 / 来源单据数 / 状态
 * 实测缺口（按「实事求是」显示来源缺失，不编）：
 *   · status 全部为 issued（10,174 张），没有作废/红冲记录
 *   · issuedOn（开票日期）全空、customerCode（客户）全空
 * 因此原设计的「开票申请 / 开票记录 / 红冲」三阶段 tab 无法保留——老库只有已开票一种事实，
 * 摆三个空阶段等于编数据；改为「发票清单 + 单票详情」，版式（左列表右详情）不变。
 */
import React, { useEffect, useMemo, useState } from 'react';
import './invoiceHistory.css';

const STATUS_CN = { issued: '已开票', voided: '已作废', red: '已红冲' };
const dash = (v) => (v === null || v === undefined || v === '' ? '来源缺失' : String(v));

export default function InvoiceHistory() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState('');
  const pageSize = 20;

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch(`/api/tnet/page/invoiceHistory?page=${page}&pageSize=${pageSize}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        setItems(d.items || []); setTotal(d.total || 0);
        const f = (d.items || [])[0];
        if (f && !(d.items || []).some((x) => x.id === selected)) setSelected(f.id);
      })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [page]);

  const rows = useMemo(() => items.filter((x) => !q.trim() || String(x.invoiceNo || '').includes(q.trim())), [items, q]);
  const cur = rows.find((x) => x.id === selected) || rows[0] || items[0] || null;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const st = (s) => STATUS_CN[s] || dash(s);
  const pageSum = rows.reduce((a, x) => a + (Number(x.amount) || 0), 0);

  return <main className="ihd-page">
    <header className="ihd-header"><div><p>财务工作 / 发票跟进</p><h1>发票记录与后续处理</h1><span>按发票号查看金额、行数与来源单据。共 {total.toLocaleString()} 张发票。</span></div><a href="#settlement-journey">返回结算跟进</a></header>
    <div className="ihd-notice">本页只读：不开票、不审核、不付款。现有数据发票只有「已开票」一种状态，没有作废与红冲记录；开票日期与客户字段实测为空，显示「来源缺失」。</div>
    <div className="ihd-layout">
      <section className="ihd-card">
        <h2>发票清单</h2>
        <p>第 {page} / {pageCount} 页 · 本页 {rows.length} 张 · 本页金额合计 ¥{pageSum.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        <label><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="在当前页内按发票号筛选" /></label>
        <div className="ihd-list">{rows.map((x) => <button type="button" key={x.id} aria-pressed={selected === x.id} onClick={() => setSelected(x.id)}>
          <strong>{dash(x.invoiceNo)}</strong><span>{st(x.status)} · ¥{Number(x.amount || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </button>)}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>上一页</button>
          <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((p) => Math.max(1, Math.min(pageCount, p + 1)))}>下一页</button>
        </div>
        {loading && <p>正在读取发票…</p>}
        {error && <p>读取失败：{error}</p>}
      </section>

      {cur && <section className="ihd-card ihd-detail" aria-live="polite">
        <div className="ihd-title"><div><p>发票跟进 / 单票</p><h2>发票 {dash(cur.invoiceNo)}</h2></div><span>{st(cur.status)}</span></div>
        <p>金额、行数与来源单据取自现有数据原值；开票日期与客户现有数据未提供，不补。</p>
        <h3>资料核对</h3>
        <dl>
          <div><dt>发票号码</dt><dd>{dash(cur.invoiceNo)}</dd></div>
          <div><dt>金额</dt><dd>¥{Number(cur.amount || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</dd></div>
          <div><dt>行数</dt><dd>{cur.lineCount == null ? '来源缺失' : String(cur.lineCount)}</dd></div>
          <div><dt>来源单据数</dt><dd>{cur.sourceBillCount == null ? '来源缺失' : String(cur.sourceBillCount)}</dd></div>
          <div><dt>开票日期</dt><dd>来源缺失</dd></div>
          <div><dt>客户</dt><dd>来源缺失</dd></div>
          <div><dt>作废时间</dt><dd>{cur.voidedAt ? String(cur.voidedAt) : '无作废记录'}</dd></div>
        </dl>
        <details className="ihd-record" key={cur.id}><summary>查看单票字段原文</summary>
          <dl>{Object.entries(cur).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v === null || v === '' ? '（空）' : String(v)}</dd></div>)}</dl>
          <p>原文用于核对，不替代业务结论。本页不开票、不红冲、不修改票面。</p>
        </details>
        <div className="ihd-next"><strong>下一步</strong><p>需核对票面与结算资料时，进入结算跟进；收款由出纳另行登记。</p><a href="#invoice-match-demo">查看发票核对 →</a></div>
        <small>切换仅查看记录，不会带入工作区单据。</small>
      </section>}
    </div>
  </main>;
}
