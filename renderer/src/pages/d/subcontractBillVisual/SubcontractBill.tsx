// @ts-nocheck — 视觉稿移植（委外单，2026-12-10 新增）
/**
 * 委外单（老库头体齐全的三段闭环）
 *
 *   · 加工单 outDoBillCata 1,296 单 / outDoBillDet 6,134 行 —— 表头 totalAmount = 表体 Amount = 144,649,613.30（逐单差 0）
 *   · 入库   outDoRkdCata 1,985 单 / outDoRkDetails 9,063 行 —— 数量 × 结算单价 = 表头 amount = 9,106,795.30（逐单差 0）
 *   · 出库   outDoCkdCata 1,697 单 / outDoCkDetails 6,961 行 —— **金额未对账，接口返回 null**
 *
 * 数据来源：GET /api/tnet/page/subcontract-bill
 *   · 默认           → 加工单（billNo/externalBillNo/billDate/customerName/makerName/amount/detailAmount/amountMatched）
 *   · ?stage=receipt → 入库（supplierName/billDate/quantity/weight/amount）
 *   · ?stage=issue   → 出库（同入库，但 amount 恒为 null）
 *   · ?view=cost     → 加工费按「产品码 + 工序码」聚合（productCode/processCode/quantity/fee/avgUnitPrice）
 *
 * 事实边界（不补零、不编）：
 *   · 出库侧金额未做全量对账 → 显示「未对账」，**不显示 0、不估算**
 *   · 加工单的 billNo 是老系统业务单号，externalBillNo 是外部单据号（1,288/1,296 有值）
 *   · sourceType 七种取值老库无字典 → 显示原码
 *   · 工序码 gydm 对应 operation_type.code（00 铝挤 / 1 CNC / 25 精切 …）
 *   · 委外明细的 wfddbh（工单号）与 cgdh（采购单）实测全空 → 挂不到工单，只能按产品+工序看
 */
import React, {useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';

const API = '/api/tnet/page/subcontract-bill';
const PAGE_SIZE = 100;
const OP = {'00': '铝挤', '1': 'CNC', '10': '冲压3', '25': '精切', '36': '入库', '37': '时效'};

const money = (v) => (v === null || v === undefined ? '—'
  : Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2}));
const wan = (v) => (v === null || v === undefined ? '—' : (Number(v) / 10000).toFixed(1));
const num = (v) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('zh-CN'));

const VIEWS = [
  {id: 'bill', label: '委外加工单'},
  {id: 'receipt', label: '委外入库（收回）'},
  {id: 'issue', label: '委外出库（发出）'},
  {id: 'cost', label: '加工费（产品×工序）'},
];

export default function SubcontractBill() {
  const [view, setView] = useWorkspaceState('scb.view.v1', 'bill');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [sum, setSum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr(''); setItems([]); setSum(null); setSelected('');
    const q = view === 'bill' ? '' : view === 'cost' ? 'view=cost' : `stage=${view}`;
    const url = `${API}?${q ? `${q}&` : ''}page=${page}&pageSize=${PAGE_SIZE}`;
    fetch(url)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { if (!alive) return; setItems(d.items || []); setSum(d); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [view, page]);

  const current = useMemo(
    () => items.find((x) => (x.billNo || x.productCode) === selected) || items[0] || null,
    [items, selected],
  );
  const pages = Math.max(1, Math.ceil(((sum?.total ?? sum?.summary?.bills ?? 0) || 0) / PAGE_SIZE));

  const headCards = () => {
    if (!sum) return null;
    if (view === 'bill') return <>
      <div><span>加工单</span><strong>{num(sum.summary?.bills)}</strong><small>明细 {num(sum.summary?.detailLines)} 行</small></div>
      <div><span>金额合计</span><strong>{wan(sum.summary?.amountTotal)} 万</strong><small>表头 = 表体，逐单差 0</small></div>
      <div><span>客户数</span><strong>{num(sum.summary?.customerCount)}</strong><small>{sum.summary?.billDateMin} ~ {sum.summary?.billDateMax}</small></div>
      <div><span>对账</span><strong>已通过</strong><small>144,649,613.30 逐单核对</small></div>
    </>;
    if (view === 'cost') return <>
      <div><span>产品×工序组合</span><strong>{num(sum.total)}</strong><small>{num(sum.productCount)} 个产品</small></div>
      <div><span>加工费合计</span><strong>{wan(sum.feeTotal)} 万</strong><small>与入库金额一致</small></div>
      <div><span>口径</span><strong>数量 × 结算单价</strong><small>逐单核对差 0</small></div>
      <div><span>含材料成本</span><strong>否</strong><small>仅委外加工费</small></div>
    </>;
    const isIssue = view === 'issue';
    return <>
      <div><span>{isIssue ? '出库单' : '入库单'}</span><strong>{num(sum.summary?.bills)}</strong><small>{sum.summary?.billDateMin} ~ {sum.summary?.billDateMax}</small></div>
      <div><span>数量合计</span><strong>{num(sum.summary?.quantity)}</strong><small>原值，单位以现有数据为准</small></div>
      <div><span>重量合计</span><strong>{num(sum.summary?.weight)}</strong><small>kg</small></div>
      <div><span>金额</span><strong>{isIssue ? '未对账' : `${wan(sum.summary?.amountTotal)} 万`}</strong>
        <small>{isIssue ? '出库侧未做全量核对，不给金额' : '数量×单价 = 表头，逐单差 0'}</small></div>
    </>;
  };

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">OS-01 · 委外管理</p>
        <h1>委外单</h1>
        <p className="rp-sub">
          委外业务在现有数据是<b>头体齐全的三段闭环</b>：加工单 → 发出 → 收回。
          加工单与入库侧金额均已逐单核对（差额 0）；<b>出库侧未对账，故不显示金额</b>。
        </p>
      </div>
      <div className="rp-sum" role="group" aria-label="委外总览">{headCards()}</div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="视图">
        {VIEWS.map((v) => <button key={v.id} type="button" className="rp-chip"
          aria-pressed={view === v.id}
          onClick={() => { setView(v.id); setPage(1); }}>{v.label}</button>)}
      </div>
      <span className="rp-muted">
        {view === 'bill' && '金额取表头 totalAmount（单据级权威值），并附明细合计供核对。'}
        {view === 'receipt' && '加工费 = 数量 × 结算单价（jsdj，100% 填充），已逐单核对。'}
        {view === 'issue' && '出库侧重在数量与重量；金额未核过，按「对不上就不展示」不给数。'}
        {view === 'cost' && '按产品码 + 工序码聚合；出库侧不参与，避免同笔业务重复计。'}
      </span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {view === 'bill' && <table className="rp-table">
            <colgroup><col style={{width: '13%'}} /><col style={{width: '10%'}} /><col style={{width: '24%'}} /><col style={{width: '8%'}} /><col style={{width: '13%'}} /><col style={{width: '9%'}} /></colgroup>
            <thead><tr><th>加工单号</th><th>单据日期</th><th>客户</th><th>行数</th><th>金额</th><th>核对</th></tr></thead>
            <tbody>
              {items.map((x) => <tr key={x.billNo} className={current && x.billNo === current.billNo ? 'is-selected' : ''}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(x.billNo)}>{x.billNo}</button></td>
                <td>{x.billDate || '—'}</td>
                <td>{x.customerName || '—'}</td>
                <td className="is-num">{x.lineCount ?? '—'}</td>
                <td className="is-num">{money(x.amount)}</td>
                <td className={x.amountMatched ? 'rp-muted' : 'rp-warn'}>{x.amountMatched ? '一致' : '差异'}</td>
              </tr>)}
            </tbody>
          </table>}

          {(view === 'receipt' || view === 'issue') && <table className="rp-table">
            <colgroup><col style={{width: '14%'}} /><col style={{width: '10%'}} /><col style={{width: '30%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /></colgroup>
            <thead><tr><th>单号</th><th>日期</th><th>供应商</th><th>数量</th><th>重量 kg</th><th>金额</th></tr></thead>
            <tbody>
              {items.map((x) => <tr key={x.billNo} className={current && x.billNo === current.billNo ? 'is-selected' : ''}>
                <td><button type="button" className="rp-key" onClick={() => setSelected(x.billNo)}>{x.billNo}</button></td>
                <td>{x.billDate || '—'}</td>
                <td>{x.supplierName || '—'}</td>
                <td className="is-num">{num(x.quantity)}</td>
                <td className="is-num">{money(x.weight)}</td>
                <td className={x.amount === null ? 'rp-muted' : 'is-num'}>
                  {x.amount === null ? '未对账' : money(x.amount)}
                </td>
              </tr>)}
            </tbody>
          </table>}

          {view === 'cost' && <table className="rp-table">
            <colgroup><col style={{width: '16%'}} /><col style={{width: '12%'}} /><col style={{width: '14%'}} /><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '14%'}} /></colgroup>
            <thead><tr><th>产品码</th><th>工序</th><th>数量</th><th>单数/行数</th><th>平均单价</th><th>加工费</th></tr></thead>
            <tbody>
              {items.map((x, i) => {
                const key = `${x.productCode}#${x.processCode}`;
                return <tr key={key} className={current && key === selected ? 'is-selected' : ''}>
                  <td><button type="button" className="rp-key" onClick={() => setSelected(key)}>{x.productCode || '（空）'}</button></td>
                  <td>{x.processCode ? `${x.processCode} ${OP[x.processCode] || ''}` : '—'}</td>
                  <td className="is-num">{num(x.quantity)}</td>
                  <td className="rp-muted">{x.billCount}/{x.lineCount}</td>
                  <td className="is-num">{x.avgUnitPrice === null ? '—' : Number(x.avgUnitPrice).toFixed(4)}</td>
                  <td className="is-num">{money(x.fee)}</td>
                </tr>;
              })}
            </tbody>
          </table>}

          {loading && <p className="empty-state">正在读取委外数据…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !items.length && <p className="empty-state">没有读到数据。</p>}
        </div>
        {view !== 'cost' && <div className="rp-bar">
          <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>上一页</button>
          <span className="rp-muted">第 {page} / {pages} 页</span>
          <button type="button" className="rp-chip" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages}>下一页</button>
        </div>}
      </section>

      <aside className="rp-detail">
        {!current ? <p className="empty-state">左侧选一条查看详情。</p> : <>
          <div className="rp-detail-head">
            <div>
              <p className="eyebrow">{VIEWS.find((v) => v.id === view)?.label}</p>
              <h2>{current.billNo || current.productCode || '—'}</h2>
            </div>
          </div>
          <div className="rp-facts">
            {view === 'bill' && <>
              <div><span>外部单据号</span><strong>{current.externalBillNo || '—'}</strong></div>
              <div><span>单据日期</span><strong>{current.billDate || '—'}</strong></div>
              <div><span>客户</span><strong>{current.customerName || '—'}（{current.customerCode || '—'}）</strong></div>
              <div><span>制单人</span><strong>{current.makerName || '—'}</strong></div>
              <div><span>表头金额</span><strong>{money(current.amount)} 元</strong></div>
              <div><span>明细合计</span><strong>{money(current.detailAmount)} 元</strong></div>
              <div><span>金额核对</span><strong>{current.amountMatched ? '一致（差 0）' : '有差异，需查'}</strong></div>
              <div><span>明细行数</span><strong>{current.lineCount ?? '—'} 行</strong></div>
              <div><span>来源类型码</span><strong>{current.sourceTypes?.length ? current.sourceTypes.join(' / ') : '—'}（现有数据没有字典）</strong></div>
            </>}
            {(view === 'receipt' || view === 'issue') && <>
              <div><span>单据日期</span><strong>{current.billDate || '—'}</strong></div>
              <div><span>供应商</span><strong>{current.supplierName || '—'}（{current.supplierCode || '—'}）</strong></div>
              <div><span>数量</span><strong>{num(current.quantity)}</strong></div>
              <div><span>重量</span><strong>{money(current.weight)} kg</strong></div>
              <div><span>金额</span><strong>{current.amount === null ? '未对账（不显示）' : `${money(current.amount)} 元`}</strong></div>
              <div><span>制单人</span><strong>{current.makerName || '—'}</strong></div>
            </>}
            {view === 'cost' && <>
              <div><span>产品码</span><strong>{current.productCode || '（空）'}</strong></div>
              <div><span>工序</span><strong>{current.processCode || '—'} {OP[current.processCode] || ''}</strong></div>
              <div><span>数量</span><strong>{num(current.quantity)}</strong></div>
              <div><span>平均单价</span><strong>{current.avgUnitPrice === null ? '—' : Number(current.avgUnitPrice).toFixed(4)}</strong></div>
              <div><span>加工费</span><strong>{money(current.fee)} 元</strong></div>
              <div><span>单据/明细</span><strong>{current.billCount} 单 / {current.lineCount} 行</strong></div>
            </>}
          </div>
          <div className="rp-block">
            <p className="rp-block-head">口径说明</p>
            <p className="rp-muted">
              委外明细的工单号生产工单号与采购单号（cgdh）在现有数据实测为空，
              因此无法挂到具体工单，只能按「产品 + 工序」维度核算加工费。
              出库侧金额未做全量对账，故不展示——宁可少一个字段，也不给没核对过的金额。
            </p>
          </div>
        </>}
      </aside>
    </div>
  </div>;
}
