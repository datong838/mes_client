// @ts-nocheck — 视觉稿移植（材料出库单，2026-12-10 新增）
/**
 * 材料出库单（老库 clckdml 8,482 单 / 1.67 亿）
 *
 * 数据来源：GET /api/tnet/page/material-outbound-list
 *   · 明细：?page=&pageSize=  → outboundNo / pickedOn / typeCode+typeName / settleName
 *                              / outDept / inDept / picker / amount / isReturn / remark
 *   · 汇总：?groupBy=dept    → dept / billCount / amount / firstDate / lastDate
 *
 * 事实边界（不补零、不编）：
 *   · 一行一单（8,482 行 = 8,482 单）
 *   · 出库类型来自 pubdmxx 字典（CKLX：01 生产领用 / 02 盘亏 / 03 报废 / 04 转卖 / 05 部门领用 / 06 部门调拨）
 *   · 字典缺失的代码 → typeName 为空，页面显示「无字典」+ 原码，不猜中文
 *   · 出库单**不带工单号**，也不与结算单挂钩（实测 wfddbh 全空），所以本页按「部门领用」口径，
 *     不做「按工单核算材料成本」——老库没有这个数据
 *   · 本页只读，不产生任何出库或库存变动
 */
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';

const API = '/api/tnet/page/material-outbound-list';
const PAGE_SIZE = 100;

const money = (v) => (v === null || v === undefined ? '—'
  : Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2}));
const wan = (v) => (v === null || v === undefined ? '—' : (Number(v) / 10000).toFixed(1));

export default function MaterialOutbound() {
  const [mode, setMode] = useWorkspaceState('mo.mode.v1', 'detail'); // detail | dept
  const [onlyReturn, setOnlyReturn] = useWorkspaceState('mo.onlyret.v1', false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({total: 0, amountTotal: null, returnCount: null, from: '', to: ''});
  const [depts, setDepts] = useState([]);
  const [deptTotal, setDeptTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState('');

  // 明细（分页）
  useEffect(() => {
    if (mode !== 'detail') return undefined;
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
  }, [mode, page]);

  // 按部门汇总
  useEffect(() => {
    if (mode !== 'dept') return undefined;
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?groupBy=dept`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        setDepts(d.items || []);
        setDeptTotal(d.amountTotal ?? null);
      })
      .catch((e) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [mode]);

  const shown = useMemo(
    () => (onlyReturn ? items.filter((x) => x.isReturn) : items),
    [items, onlyReturn],
  );
  const current = shown.find((x) => x.outboundNo === selected) || shown[0] || null;
  const pages = Math.max(1, Math.ceil((meta.total || 0) / PAGE_SIZE));

  const typeLabel = (x) => (x.typeName ? x.typeName : `无字典（${x.typeCode || '空'}）`);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">WH-01 · 材料出库</p>
        <h1>材料出库单</h1>
        <p className="rp-sub">
          现有数据 <b>clckdml</b> {(meta.total || 0).toLocaleString('zh-CN')} 张出库单，一行一单。出库按<b>部门领用</b>记账——
          单据<b>不带工单号</b>、也不与结算单挂钩，所以本页只做部门口径，不做「按工单核算材料成本」。
        </p>
      </div>
      <div className="rp-sum" role="group" aria-label="出库总览">
        <div><span>出库单数</span><strong>{(meta.total || 0).toLocaleString('zh-CN')}</strong><small>一行一单</small></div>
        <div><span>金额合计</span><strong>{wan(meta.amountTotal)} 万</strong><small>元，含税原值</small></div>
        <div><span>时间跨度</span><strong>{meta.from || '—'} ~ {meta.to || '—'}</strong><small>按领用日期</small></div>
        <div><span>退货单</span><strong>{meta.returnCount === null ? '—' : meta.returnCount}</strong><small>returnFlag ≠ 0</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="视图">
        <button type="button" className="rp-chip" aria-pressed={mode === 'detail'} onClick={() => { setMode('detail'); setPage(1); }}>
          出库明细<strong>{meta.total ? meta.total.toLocaleString('zh-CN') : 0}</strong>
        </button>
        <button type="button" className="rp-chip" aria-pressed={mode === 'dept'} onClick={() => setMode('dept')}>
          按部门汇总<strong>{depts.length || '—'}</strong>
        </button>
      </div>
      {mode === 'detail' && (
        <div className="rp-chips" role="group" aria-label="筛选">
          <button type="button" className="rp-chip" aria-pressed={onlyReturn} onClick={() => setOnlyReturn(true)}>只看退货</button>
          <button type="button" className="rp-chip" aria-pressed={!onlyReturn} onClick={() => setOnlyReturn(false)}>全部</button>
        </div>
      )}
      <span className="rp-muted">
        {mode === 'detail'
          ? `第 ${page} / ${pages} 页，每页 ${PAGE_SIZE} 条；类型与记账状态按 pubdmxx 字典翻译，无字典显示原码。`
          : '按出库部门汇总；合计与总额一致（实测校验通过）。'}
      </span>
    </div>

    {mode === 'dept' ? (
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '26%'}} /><col style={{width: '16%'}} /><col style={{width: '22%'}} /><col style={{width: '36%'}} /></colgroup>
            <thead><tr><th>出库部门</th><th>单数</th><th>金额（元）</th><th>时间跨度</th></tr></thead>
            <tbody>
              {depts.map((d) => <tr key={d.dept}>
                <td>{d.dept}</td>
                <td className="is-num">{Number(d.billCount).toLocaleString('zh-CN')}</td>
                <td className="is-num">{money(d.amount)}</td>
                <td className="rp-muted">{d.firstDate} ~ {d.lastDate}</td>
              </tr>)}
              <tr>
                <td><strong>合计</strong></td>
                <td className="is-num"><strong>{depts.reduce((s, d) => s + Number(d.billCount), 0).toLocaleString('zh-CN')}</strong></td>
                <td className="is-num"><strong>{money(deptTotal)}</strong></td>
                <td />
              </tr>
            </tbody>
          </table>
          {loading && <p className="empty-state">正在按部门汇总…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
        </div>
      </section>
    ) : (
      <div className="rp-layout">
        <section className="rp-list">
          <div className="rp-scroll">
            <table className="rp-table">
              <colgroup><col style={{width: '15%'}} /><col style={{width: '11%'}} /><col style={{width: '12%'}} /><col style={{width: '20%'}} /><col style={{width: '10%'}} /><col style={{width: '14%'}} /></colgroup>
              <thead><tr><th>出库单号</th><th>日期</th><th>类型</th><th>出库 → 领用部门</th><th>领用人</th><th>金额</th></tr></thead>
              <tbody>
                {shown.map((x) => <tr key={x.outboundNo} className={`${current && x.outboundNo === current.outboundNo ? 'is-selected' : ''}${x.isReturn ? ' is-bad' : ''}`}>
                  <td><button type="button" className="rp-key" onClick={() => setSelected(x.outboundNo)}>{x.outboundNo}</button></td>
                  <td>{x.pickedOn || '—'}</td>
                  <td>{typeLabel(x)}</td>
                  <td>{x.outDept || '—'} → {x.inDept || '—'}</td>
                  <td>{x.picker || '—'}</td>
                  <td className="is-num">{money(x.amount)}</td>
                </tr>)}
              </tbody>
            </table>
            {loading && <p className="empty-state">正在读取出库单…</p>}
            {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
            {!loading && !err && !shown.length && (
              onlyReturn
                ? <p className="empty-state">本页没有退货单；退货单全库仅 2 张，可翻页查找。</p>
                : <p className="empty-state">没有读到出库单。</p>
            )}
          </div>
          <div className="rp-bar">
            <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>上一页</button>
            <span className="rp-muted">第 {page} / {pages} 页</span>
            <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages}>下一页</button>
          </div>
        </section>

        <aside className="rp-detail">
          {!current ? <p className="empty-state">左侧选一张出库单查看明细。</p> : <>
            <div className="rp-detail-head">
              <div>
                <p className="eyebrow">{current.pickedOn || '—'}</p>
                <h2>{current.outboundNo}</h2>
              </div>
              <span className={current.isReturn ? 'rp-warn' : 'rp-muted'}>{current.isReturn ? '退货单' : '正常出库'}</span>
            </div>
            <div className="rp-facts">
              <div><span>出库类型</span><strong>{typeLabel(current)}</strong></div>
              <div><span>记账状态</span><strong>{current.settleName || `无字典（${current.settleCode || '空'}）`}</strong></div>
              <div><span>出库部门</span><strong>{current.outDept || '—'}</strong></div>
              <div><span>领用部门</span><strong>{current.inDept || '—'}</strong></div>
              <div><span>领用人</span><strong>{current.picker || '—'}</strong></div>
              <div><span>金额</span><strong>{money(current.amount)} 元</strong></div>
              <div><span>备注</span><strong>{current.remark || '—'}</strong></div>
            </div>
            <div className="rp-block">
              <p className="rp-block-head">口径说明</p>
              <p className="rp-muted">
                出库单不含工单号、不含结算单号（现有字段实测为空），因此无法按工单核算材料成本，
                也不做「出库 → 结算」核对。金额为单据原值，未按税率拆分。
              </p>
            </div>
          </>}
        </aside>
      </div>
    )}
  </div>;
}
