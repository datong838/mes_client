// @ts-nocheck — 视觉稿移植（材料入库单，2026-12-10 新增）
/**
 * 材料入库单（老库 clrkdml 4,610 单 / 1.98 亿，明细 clrkdnr 9,808 行）
 *
 * 数据来源：GET /api/tnet/page/material-inbound-list
 *   · 列表：?page=&pageSize=  → inboundNo / receivedOn / supplierName / amount / lineCount / isReturn
 *   · 明细：?inboundNo=<单号> → head(供应商/日期/金额/类型/记账/发票号/制单人) + lines(材料码/批号/数量/单价/金额/税率/税额/采购单号/送货单号)
 *   · 汇总字段：total 4,610 / amountTotal 198,410,174.31 / returnCount 4 / dateRange
 *
 * 事实边界（不补零、不编）：
 *   · 一行一单（4,610 行 = 4,610 单），明细合计 9,808 行
 *   · **老库状态字段全是单一常量、从未流转**（rkms/jzzt/rkdzt/rkly/wllx）→ 所有单显示同一状态，这是老库事实
 *   · **djlx 实测 0/1，而字典 RKDXLX 编码是 01/02，值域对不上** → 只显示原码并标「无字典」，不猜 0=外购外协
 *   · 本页只读，不产生任何入库或库存变动；与 /page/warehouseReceiving（新表）不是同一份数据
 */
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';

const API = '/api/tnet/page/material-inbound-list';
const PAGE_SIZE = 100;

const money = (v) => (v === null || v === undefined ? '—'
  : Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2}));
const wan = (v) => (v === null || v === undefined ? '—' : (Number(v) / 10000).toFixed(1));

export default function MaterialInbound() {
  const [onlyReturn, setOnlyReturn] = useWorkspaceState('mi.onlyret.v1', false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({total: 0, amountTotal: null, returnCount: null, from: '', to: ''});
  // P10/F33：明细行数现算（原誊写死 9,808；receiving-summary 与本页同源 clrkdnr）
  const [detailLines, setDetailLines] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/receiving-summary', {headers: {Accept: 'application/json'}})
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => { if (alive) setDetailLines(d?.summary?.receiptLines ?? null); });
    return () => { alive = false; };
  }, []);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState('');
  const [detail, setDetail] = useState(null);
  const [dLoading, setDLoading] = useState(false);
  const [dErr, setDErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?page=${page}&pageSize=${PAGE_SIZE}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        setItems(d.items || []);
        setMeta({
          total: Number(d.total || 0),
          amountTotal: d.amountTotal ?? null,
          returnCount: d.returnCount ?? null,
          from: d.dateRange?.from || '',
          to: d.dateRange?.to || '',
        });
      })
      .catch((e) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [page]);

  // 明细：点单号才拉（4,610 单不可能一次全取）
  useEffect(() => {
    if (!selected) { setDetail(null); return undefined; }
    let alive = true;
    setDLoading(true); setDErr('');
    fetch(`${API}?inboundNo=${encodeURIComponent(selected)}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { if (alive) setDetail(d); })
      .catch((e) => { if (alive) setDErr(String(e.message || e)); })
      .finally(() => { if (alive) setDLoading(false); });
    return () => { alive = false; };
  }, [selected]);

  const shown = useMemo(
    () => (onlyReturn ? items.filter((x) => x.isReturn) : items),
    [items, onlyReturn],
  );
  const current = shown.find((x) => x.inboundNo === selected) || null;
  const pages = Math.max(1, Math.ceil((meta.total || 0) / PAGE_SIZE));

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">WH-02 · 材料入库</p>
        <h1>材料入库单</h1>
        <p className="rp-sub">
          现有数据 <b>clrkdml</b> {(meta.total || 0).toLocaleString('zh-CN')} 张入库单（明细 <b>clrkdnr</b> {detailLines === null ? '—' : detailLines.toLocaleString('zh-CN')} 行），一行一单。
          单据类型码与字典值域不一致，本页只显示原码，不猜中文名。
        </p>
      </div>
      <div className="rp-sum" role="group" aria-label="入库总览">
        <div><span>入库单数</span><strong>{(meta.total || 0).toLocaleString('zh-CN')}</strong><small>一行一单 / 明细 {detailLines === null ? '—' : detailLines.toLocaleString('zh-CN')} 行</small></div>
        <div><span>金额合计</span><strong>{wan(meta.amountTotal)} 万</strong><small>元，含税原值</small></div>
        <div><span>时间跨度</span><strong>{meta.from || '—'} ~ {meta.to || '—'}</strong><small>按收货日期</small></div>
        <div><span>退货单</span><strong>{meta.returnCount === null ? '—' : meta.returnCount}</strong><small>returnFlag ≠ 0</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="筛选">
        <button type="button" className="rp-chip" aria-pressed={onlyReturn} onClick={() => setOnlyReturn(true)}>只看退货</button>
        <button type="button" className="rp-chip" aria-pressed={!onlyReturn} onClick={() => setOnlyReturn(false)}>全部</button>
      </div>
      <span className="rp-muted">
        第 {page} / {pages} 页，每页 {PAGE_SIZE} 条；点单号看明细行。现有状态字段是单一常量（从未流转），故所有单同一状态。
      </span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '15%'}} /><col style={{width: '11%'}} /><col style={{width: '26%'}} /><col style={{width: '8%'}} /><col style={{width: '9%'}} /><col style={{width: '14%'}} /></colgroup>
            <thead><tr><th>入库单号</th><th>收货日期</th><th>供应商</th><th>行数</th><th>类型码</th><th>金额</th></tr></thead>
            <tbody>
              {shown.map((x) => <tr key={x.inboundNo} className={`${current && x.inboundNo === current.inboundNo ? 'is-selected' : ''}${x.isReturn ? ' is-bad' : ''}`}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(x.inboundNo)}>{x.inboundNo}</button></td>
                <td>{x.receivedOn || '—'}</td>
                <td>{x.supplierName || '—'}</td>
                <td className="is-num">{x.lineCount ?? '—'}</td>
                <td>{x.typeName || `无字典（${x.typeCode || '空'}）`}</td>
                <td className="is-num">{money(x.amount)}</td>
              </tr>)}
            </tbody>
          </table>
          {loading && <p className="empty-state">正在读取入库单…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !shown.length && (
            onlyReturn ? <p className="empty-state">本页没有退货单；全库仅 4 张，可翻页查找。</p>
              : <p className="empty-state">没有读到入库单。</p>
          )}
        </div>
        <div className="rp-bar">
          <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>上一页</button>
          <span className="rp-muted">第 {page} / {pages} 页</span>
          <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages}>下一页</button>
        </div>
      </section>

      <aside className="rp-detail">
        {!selected ? <p className="empty-state">左侧点「入库单号」查看明细行。</p> : <>
          <div className="rp-detail-head">
            <div>
              <p className="eyebrow">{detail?.head?.receivedAt?.slice(0, 10) || '—'}</p>
              <h2>{selected}</h2>
            </div>
            <span className="rp-muted">{detail?.lines?.length ?? 0} 行</span>
          </div>
          {dLoading && <p className="empty-state">正在读取明细…</p>}
          {!dLoading && dErr && <p className="empty-state">明细读取失败：{dErr}</p>}
          {!dLoading && !dErr && detail && <>
            <div className="rp-facts">
              <div><span>供应商</span><strong>{detail.head?.supplierName || '—'}（{detail.head?.supplierCode || '—'}）</strong></div>
              <div><span>类型码</span><strong>{detail.head?.typeName || `无字典（${detail.head?.typeCode || '空'}）`}</strong></div>
              <div><span>记账状态</span><strong>{detail.head?.settleName || '—'}</strong></div>
              <div><span>单据金额</span><strong>{money(detail.head?.amount)} 元</strong></div>
              <div><span>发票号</span><strong>{detail.head?.invoiceNo || '—'}</strong></div>
              <div><span>制单人</span><strong>{detail.head?.makerName || '—'}</strong></div>
            </div>
            <div className="rp-block">
              <p className="rp-block-head">明细行（{detail.lines?.length || 0}）</p>
              <table className="rp-table">
                <thead><tr><th>材料码</th><th>数量</th><th>单价</th><th>金额</th><th>税率</th><th>采购单</th></tr></thead>
                <tbody>
                  {(detail.lines || []).map((l, i) => <tr key={`${l.materialCode}-${i}`}>
                    <td>{l.materialCode}</td>
                    <td className="is-num">{l.quantity ?? '—'}</td>
                    <td className="is-num">{money(l.unitPrice)}</td>
                    <td className="is-num">{money(l.amount)}</td>
                    <td className="is-num">{l.taxRate ?? '—'}</td>
                    <td className="rp-muted">{l.purchaseOrderNo || '—'}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <div className="rp-block">
              <p className="rp-block-head">口径说明</p>
              <p className="rp-muted">
                现有的状态字段（类型/记账/入库方式/物料类型）实测全是单一常量、从未流转，
                所以所有单据显示同一状态，这是现有数据事实而非接口问题。djlx 实测取值 0/1，
                而字典 RKDXLX 编码为 01/02，值域对不上，因此只显示原码，不推断 0 = 外购外协。
              </p>
            </div>
          </>}
        </>}
      </aside>
    </div>
  </div>;
}
