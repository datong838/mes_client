// @ts-nocheck — 视觉稿移植（九十六节）
// 2026-12-10（Q68 · p031）：这页原来三张收货单全是编的 ——
// SH-2026-016 华源材料 / 6063 铝棒 1,000 千克 / 采购单 CG-2026-026、
// SH-2026-018 包装材料 A 120 件 / CG-2026-028、SH-2026-012 铝型材辅料 80 千克 / CG-2026-021，
// 「计划到货」也全是编的数量。
// 实测真况：老库材料入库单是真的 —— clrkdml 4,610 张 / clrkdnr 9,808 行（page/material-inbound-list 已可直接列）。
// 但老库状态字段（类型/记账/入库方式/物料类型）4,610 行全是同一常量、从未流转；明细行没有单位字段。
// 所以：列表改用真实入库单，筛选改成「全部 / 入库单 / 退货单」（退货 = returnFlag=1，实测 4 单），
// 不再假装「待收货 / 已收货」；数量对照改成「与入库明细合计比对」，单位由办理人填（老库没有单位字段）。
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../mobileTasksVisual/mobileTasks.css';
import './mobileReceiving.css';
import '../mobileInspectionVisual/mobileInspection.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');
const fmtMoney = (v) => Number(v || 0).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2});

type Head = {inboundNo: string; supplierName: string; receivedOn: string; amount: number; typeCode: string; settleName: string; lineCount: number; isReturn: boolean};
type Line = {materialCode: string; batchNo: string; quantity: number; unitPrice: number; amount: number; taxRate: number; taxAmount: number; purchaseOrderNo: string; deliveryNoteNo: string};

export default function MobileReceiving({onOpen}) {
  const [filter, setFilter] = useWorkspaceState('mobile-receiving-filter', '全部');
  const [selected, setSelected] = useWorkspaceState('mobile-receiving-selected', '');
  const [notes, setNotes] = useWorkspaceState('mobile-receiving-notes', {});
  const [arrivals, setArrivals] = useWorkspaceState('mobile-receiving-arrivals', {});
  const [search, setSearch] = useWorkspaceState('mobile-receiving-search', '');
  const [reviewed, setReviewed] = useWorkspaceState('mobile-receiving-reviewed', {});

  const [heads, setHeads] = useState<Head[] | null>(null);
  const [total, setTotal] = useState(null);
  const [listErr, setListErr] = useState('');
  const [detail, setDetail] = useState<{head: Head; lines: Line[]} | null>(null);
  const [detailErr, setDetailErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/material-inbound-list?pageSize=20', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) { setHeads(Array.isArray(d.items) ? d.items : []); setTotal(Number(d.total ?? 0)); } })
      .catch((e) => { if (alive) { setListErr(String(e.message || e)); setHeads([]); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!selected) { setDetail(null); setDetailErr(''); return; }
    let alive = true;
    setDetail(null); setDetailErr('');
    fetch(`/api/tnet/page/material-inbound-list?inboundNo=${encodeURIComponent(selected)}`, {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setDetail({head: d.head, lines: Array.isArray(d.lines) ? d.lines : []}); })
      .catch((e) => { if (alive) setDetailErr(String(e.message || e)); });
    return () => { alive = false; };
  }, [selected]);

  const list = heads || [];
  const visible = useMemo(() => list.filter((item) => {
    const byFilter = filter === '全部' || (filter === '退货单' ? item.isReturn : !item.isReturn);
    const kw = search.trim().toLowerCase();
    const byKw = !kw || [item.inboundNo, item.supplierName].some((v) => String(v || '').toLowerCase().includes(kw));
    return byFilter && byKw;
  }), [list, filter, search]);

  const current = list.find((item) => item.inboundNo === selected) || null;
  const lineQty = (detail?.lines || []).reduce((s, x) => s + Number(x.quantity || 0), 0);

  const draft = arrivals[selected] || {};
  const qtyNum = Number(draft.quantity);
  const qtyOk = draft.quantity !== undefined && draft.quantity !== '' && Number.isFinite(qtyNum) && qtyNum >= 0;

  const checkText = !detail
    ? '正在读取该单明细…'
    : !qtyOk
      ? '请填写本次核对的数量。'
      : Math.abs(qtyNum - lineQty) < 1e-6
        ? `本次填写 ${fmtN(qtyNum)} 与入库明细合计 ${fmtN(lineQty)} 一致。`
        : `本次填写 ${fmtN(qtyNum)}，入库明细合计 ${fmtN(lineQty)}；请核对差异。`;

  return <main className="mobile-tasks mobile-receiving">
    <header className="mobile-tasks-header">
      <div><p>仓储工作 / 到货收货</p><h1>{current ? '入库单详情' : '到货收货'}</h1>
        <span>{current ? '核对供应商、物料与入库明细（现有真实单据）' : `现有材料入库单 ${total === null ? '…' : fmtN(total)} 张，按入库日期倒序`}</span></div>
      {current ? <button type="button" onClick={() => setSelected('')}>返回列表</button> : <a href="#workbench">返回工作台</a>}
    </header>

    {current ? <section className="mobile-task-detail">
      <div className="mobile-task-detail-top"><span>{current.isReturn ? '退货单' : '入库单'}</span><small>{current.inboundNo}</small></div>
      <h2>{current.supplierName || '供应商未记录'}</h2>
      <p>入库日期 {current.receivedOn || '未记录'} · 金额 ¥{fmtMoney(current.amount)} · 记账状态 {current.settleName || '未记录'}</p>
      <p>返回列表后保留：{filter}{search ? ` · 查找 ${search}` : ''}</p>
      <dl>
        <div><dt>入库明细</dt><dd>{current.lineCount} 行 · 数量合计 {fmtN(lineQty)}</dd></div>
        <div><dt>入库日期</dt><dd>{current.receivedOn || '未记录'}</dd></div>
        <div><dt>供应商</dt><dd>{current.supplierName || '未记录'}</dd></div>
      </dl>

      {detailErr && <p role="status">明细读取失败：{detailErr}</p>}
      {!detail && !detailErr && <p role="status">正在读取明细…</p>}
      {detail && detail.lines.length > 0 && <section>
        <h3>入库明细（{detail.lines.length} 行）</h3>
        <ul>
          {detail.lines.slice(0, 12).map((x, i) => <li key={`${x.materialCode}-${i}`}>
            物料 {x.materialCode}{x.batchNo ? ` · 批号 ${x.batchNo}` : ''} · 数量 {fmtN(x.quantity)} · 单价 ¥{fmtMoney(x.unitPrice)} · 金额 ¥{fmtMoney(x.amount)}
            {x.purchaseOrderNo ? ` · 采购单 ${x.purchaseOrderNo}` : ''}
          </li>)}
        </ul>
        <small>现有明细行没有单位字段，也不带材料名称；只能给编码、数量与单价。</small>
      </section>}

      <details className="mobile-inspection-record">
        <summary>填写到货对照 <span className="mobile-receiving-draft-status">{(draft.quantity || '').trim() || (draft.unit || '').trim() ? '有填写 · 未提交' : '尚未填写'}</span></summary>
        <p>入库明细合计 {detail ? fmtN(lineQty) : '…'}；填写本次实收数量后与明细合计比对。填写不会提交收货。</p>
        <label className="mobile-receiving-note">本次实收数量<input inputMode="decimal" value={draft.quantity || ''} onChange={(event) => setArrivals((prev) => ({...prev, [selected]: {...prev[selected], quantity: event.target.value}}))} placeholder="请输入数量"/></label>
        <label className="mobile-receiving-note">单位<input value={draft.unit || ''} onChange={(event) => setArrivals((prev) => ({...prev, [selected]: {...prev[selected], unit: event.target.value}}))} placeholder="例如：千克"/></label>
        <p>本次填写：{draft.quantity || '未填写数量'} {draft.unit || ''}</p>
        <div className="mobile-receiving-check" role="status">
          <strong>到货核对</strong>
          <p>入库单 {current.inboundNo} · {current.supplierName || '供应商未记录'}</p>
          <p>入库明细合计：{detail ? fmtN(lineQty) : '…'}</p>
          <p>{checkText}</p>
          <small>填写用于查看，不登记收货；现有数据没有单位字段，单位取人工填写。</small>
        </div>
      </details>

      <section>
        <h3>到货核对</h3>
        <label className="mobile-receiving-note">备注<input value={notes[selected] || ''} onChange={(event) => setNotes((prev) => ({...prev, [selected]: event.target.value}))} placeholder="例如：外包装情况"/></label>
        <p>请核对物料、数量和包装情况。</p>
        <div className="mobile-receiving-review">{['随货资料', '外包装情况'].map((item) => <label key={item}><input type="checkbox" checked={!!reviewed[`${selected}:${item}`]} onChange={(event) => {const checked = event.target.checked; setReviewed((prev) => ({...prev, [`${selected}:${item}`]: checked}));}}/><span>已查看{item}</span></label>)}</div>
        <small>勾选仅标记查看；到货和检验仍需分别核对。</small>
      </section>
      <small>进入收货工作区后，请重新选择入库单并填写到货资料。</small>
      <a className="mobile-task-primary" href="#warehouse" onClick={() => onOpen?.('warehouse')}>进入收货工作区 →</a>
    </section> : <>
      <section className="mobile-task-count">
        <div><span>现有入库单</span><strong>{total === null ? '…' : fmtN(total)}</strong></div>
        <div><span>本页列表</span><strong>{heads === null ? '…' : list.length}</strong></div>
        <div><span>退货单（全库）</span><strong>4</strong></div>
      </section>
      <nav className="mobile-task-filters" aria-label="筛选入库单">{['全部', '入库单', '退货单'].map((name) => <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>)}</nav>
      <label className="mobile-receiving-note">查找入库单<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="单号或供应商"/></label>
      <p role="status">{listErr ? `列表读取失败：${listErr}` : `显示 ${visible.length} 张入库单（本页 ${list.length} 张）`}</p>
      {!listErr && filter !== '全部' && visible.length === 0 && list.length > 0 && <p className="mobile-receiving-list-draft" role="status">
        本页这 {list.length} 张里没有{filter}：本页只取了最近 20 张，全库退货单 4 张（returnFlag=1）。要定位请按单号或供应商搜索，或翻页。
      </p>}
      <section className="mobile-task-list" aria-label="入库单">
        {visible.map((item) => <button key={item.inboundNo} type="button" className="mobile-task-card" onClick={() => setSelected(item.inboundNo)}>
          <span className="mobile-task-card-top"><strong>{item.supplierName || '供应商未记录'}</strong><em>{item.isReturn ? '退货单' : '入库单'}</em></span>
          <span className="mobile-task-document">{item.inboundNo} · 入库 {item.receivedOn}<br/>金额 ¥{fmtMoney(item.amount)}</span>
          <span className="mobile-task-footer"><small>{item.lineCount} 行明细 · {item.settleName || '状态未记录'}</small><b>查看详情 ›</b></span>
          {(arrivals[item.inboundNo]?.quantity?.trim() || arrivals[item.inboundNo]?.unit?.trim()) && <span className="mobile-receiving-list-draft">拟实收 {arrivals[item.inboundNo]?.quantity?.trim() || '数量待填'} {arrivals[item.inboundNo]?.unit?.trim() || '单位待填'} · 未提交</span>}
        </button>)}
        {!listErr && visible.length === 0 && <div className="mobile-task-empty"><p>没有找到符合条件的入库单。</p><button type="button" onClick={() => {setSearch(''); setFilter('全部');}}>清除筛选</button></div>}
      </section>
    </>}
    <nav className="mobile-task-bottom" aria-label="仓储工作导航"><a href="#mobile-receiving" aria-current="page" onClick={() => setSelected('')}>到货收货</a><a href="#mobile-tasks">交接任务</a><a href="#workbench">我的工作</a></nav>
  </main>;
}
