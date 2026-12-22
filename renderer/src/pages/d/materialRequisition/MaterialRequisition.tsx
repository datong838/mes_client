// @ts-nocheck
// 已改服务端分页（服务端 page/pageSize），不再取全，因此无需 PAGE_TRUNCATION_OK 声明。
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';

// 物料需求申请（车间/部门要料）——2026-12-09 DEV-4 新建页面。
//
// 为什么新建：材料已在库里（material_requisition 4,328 单 / _line 9,408 行），端点也已就绪，
// 但系统里没有承载页面（shop-material-use 仅 16 行空壳）。数据都有，页面就该有。
//
// 数据来源：GET /api/tnet/material-requisition/list?direction=head|line
//   主单：申请单号 / 日期 / 部门 / 申请人 / 明细行数 / 状态
//   明细：行号 / 物料代码+名称 / 需求数量 / 已审 / 已发 / 单位 / 需求日期 / 原状态码 / 用途 / 领用人
// 口径：数量原值返回，跨单位不合计；单位为空显示 —，不拿物料默认单位冒充。

const API = '/api/tnet/material-requisition/list';
const PAGE = 12;

const STATUS_TEXT = {
  pending: '待审批',
  approved: '已审批',
  rejected: '已驳回',
  issued: '已发放',
  purchasing: '采购中',
  mixed: '混合状态',
};
const statusTone = (s) => (s === 'issued' ? 'ok' : s === 'rejected' ? 'bad' : s === 'approved' ? 'run' : 'wait');

export default function MaterialRequisition() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [lines, setLines] = useState([]);
  const [lineTotal, setLineTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lineLoading, setLineLoading] = useState(false);
  const [err, setErr] = useState('');
  const [status, setStatus] = useWorkspaceState('mr.status.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('mr.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('mr.sel.v1', '');
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    setLoading(true); setErr('');
    // 2026-12-10：分页下推到 SQL（端点已支持 page/pageSize/keyword），前端只取当前页
    const qs = new URLSearchParams({page: String(page), pageSize: String(PAGE)});
    if (keyword.trim()) qs.set('keyword', keyword.trim());
    return fetch(`${API}?${qs}`, {headers: {Accept: 'application/json'}})
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        const list = d.items || [];
        setRows(list);
        setTotal(d.total || list.length);
        if (list.length && !list.some(r => r.requisitionNo === selected)) setSelected(list[0].requisitionNo);
      })
      .catch(e => setErr(String(e.message || e)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, page]);

  useEffect(() => { load(); }, [load]);

  const current = rows.find(r => r.requisitionNo === selected) || rows[0] || null;

  // 选中主单后拉明细
  useEffect(() => {
    if (!current?.requisitionNo) { setLines([]); return; }
    let alive = true;
    setLineLoading(true);
    fetch(`${API}?direction=line&pageSize=200&keyword=${encodeURIComponent(current.requisitionNo)}`)
      .then(r => r.json())
      .then(d => {
        if (!alive) return;
        const list = (d.items || []).filter(x => x.requisitionNo === current.requisitionNo);
        setLines(list);
        setLineTotal(list.length);
      })
      .catch(() => { if (alive) setLines([]); })
      .finally(() => { if (alive) setLineLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.requisitionNo]);

  const filtered = useMemo(() => {
    const want = status === '全部' ? '' : Object.keys(STATUS_TEXT).find(k => STATUS_TEXT[k] === status) || '';
    return want ? rows.filter(r => r.status === want) : rows;
  }, [rows, status]);

  // 服务端已分页：页数用后端 total，不再用本页行数
  const pages = Math.max(1, Math.ceil((total || filtered.length) / PAGE));
  const pageNo = Math.min(page, pages);
  const shown = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);

  const counts = useMemo(() => {
    const c = {};
    for (const k of Object.keys(STATUS_TEXT)) c[k] = rows.filter(r => r.status === k).length;
    return c;
  }, [rows]);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PL-03 · 车间要料</p>
        <h1>物料需求申请</h1>
        <p className="rp-sub">车间与部门提的<b>要料申请</b>：一行一个物料，审批后发放或转采购。数量按原单位记录，<b>跨单位不合计</b>（同单可能同时出现件、块、kg）。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="要料概况">
        <div><span>申请单</span><strong>{total}</strong><small>全部状态</small></div>
        <div><span>待审批</span><strong>{counts.pending ?? 0}</strong><small>未批不发放</small></div>
        <div><span>已发放</span><strong>{counts.issued ?? 0}</strong><small>已出库</small></div>
        <div><span>明细行</span><strong>{current ? lineTotal : '—'}</strong><small>{current ? current.requisitionNo : '选中单据后显示'}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="按状态筛选">
        {['全部', ...Object.values(STATUS_TEXT)].map(s => {
          const key = Object.keys(STATUS_TEXT).find(k => STATUS_TEXT[k] === s);
          const n = s === '全部' ? rows.length : (key ? counts[key] ?? 0 : 0);
          return <button key={s} type="button" className="rp-chip" aria-pressed={status === s}
            onClick={() => { setStatus(s); setPage(1); }}>{s}<strong>{n}</strong></button>;
        })}
      </div>
      <label className="rp-search">查单号 / 部门 / 申请人
        <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 2026110208、制造四科、庞聚兵" />
      </label>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '20%'}} /><col style={{width: '14%'}} /><col style={{width: '24%'}} /><col style={{width: '16%'}} /><col style={{width: '10%'}} /><col style={{width: '16%'}} /></colgroup>
            <thead><tr><th>申请单号</th><th>申请日期</th><th>申请部门</th><th>申请人</th><th>行数</th><th>状态</th></tr></thead>
            <tbody>{shown.map(r => <tr key={r.requisitionNo} className={current && r.requisitionNo === current.requisitionNo ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.requisitionNo)}>{r.requisitionNo}</button></td>
              <td>{r.requestedOn || '—'}</td>
              <td>{r.departmentName || r.departmentCode || '—'}</td>
              <td>{r.requestedByName || r.requestedByCode || '—'}</td>
              <td className="is-num">{r.lineCount ?? '—'}</td>
              <td><span className={`rp-tag is-${statusTone(r.status)}`}>{STATUS_TEXT[r.status] || r.status}</span></td>
            </tr>)}</tbody>
          </table>
          {loading && <p className="empty-state">正在读取要料申请…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !shown.length && <p className="empty-state">当前筛选没有申请单。</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={total} size={PAGE} unit="单" label="要料申请分页" onChange={setPage} />
        <p className="rp-muted">共 {total} 单；列表按页面读 200 条后前端分页，筛选条件变时回第 1 页。</p>
      </section>

      <aside className="rp-detail" aria-label="申请明细">
        {!current && <p className="rp-muted">未选中申请单。</p>}
        {current && <>
          <header className="rp-detail-head">
            <small>{current.requestedOn || '—'} · {current.departmentName || '部门未填'}</small>
            <strong>{current.requisitionNo}</strong>
          </header>
          <dl className="rp-facts">
            <div><dt>申请人</dt><dd>{current.requestedByName || '—'}</dd></div>
            <div><dt>申请部门</dt><dd>{current.departmentName || '—'}</dd></div>
            <div><dt>明细行数</dt><dd>{current.lineCount ?? '—'}</dd></div>
            <div><dt>当前状态</dt><dd>{STATUS_TEXT[current.status] || current.status}</dd></div>
          </dl>

          <div className="rp-block">
            <p className="rp-block-head"><strong>明细</strong><small>{lineLoading ? '读取中…' : `${lineTotal} 行`}</small></p>
            {!lineLoading && !lines.length && <p className="rp-muted">该单没有明细行。</p>}
            {!!lines.length && <table className="rp-table">
              <thead><tr><th>行</th><th>物料</th><th>需求</th><th>已审</th><th>已发</th><th>单位</th><th>状态</th></tr></thead>
              <tbody>{lines.map(l => <tr key={l.id}>
                <td className="is-num">{l.lineNo}</td>
                <td title={l.itemCode}>{l.itemName || l.itemCode || '—'}</td>
                <td className="is-num">{l.requestedQty ?? '—'}</td>
                <td className="is-num">{l.approvedQty ?? '—'}</td>
                <td className="is-num">{l.issuedQty ?? '—'}</td>
                <td>{l.uomCode || '—'}</td>
                <td><span className={`rp-tag is-${statusTone(l.status)}`}>{STATUS_TEXT[l.status] || l.status}</span>
                  {l.rawStatus ? <small className="rp-muted"> 代码 {l.rawStatus}</small> : null}</td>
              </tr>)}</tbody>
            </table>}
          </div>

          <div className="rp-block">
            <p className="rp-block-head"><strong>口径说明</strong><small>读之前先知道</small></p>
            <ul className="rp-facts" style={{border: 0, padding: 0}}>
              <div><dt>数量</dt><dd>按原单位记录，跨单位不合计</dd></div>
              <div><dt>状态</dt><dd>聚合状态 + 保留原系统状态代码</dd></div>
              <div><dt>单位缺失</dt><dd>显示 —，不拿物料默认单位冒充</dd></div>
            </ul>
          </div>
        </>}
      </aside>
    </div>
  </div>;
}
