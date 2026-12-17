// @ts-nocheck — 视觉稿移植 + 真实数据接入（2026-12-08，数据契约卡 / 五步法）
import {useCallback, useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderChangePreviewVisual/orderChangePreview.css';
import './supplierComparison.css';

/**
 * 供应商比价 —— 数据源 `GET /api/tnet/supplier-comparison`
 *
 * 2026-12-08 接线：原来这页写死 3 家供应商（华源材料 22.00 元/千克…），
 * 现在整页数据来自真实端点（107 个物料、各自多家供应商报价）。
 *
 * 端点给什么：按物料聚合的 `quotes[]`（supplierName / unitPrice / lineCount）、
 *             `bestSupplierName`、`lowestPrice`、`summary`。
 * 端点没给什么：**预计到货日**、**报价有效期**、**报价单号** —— 老库无源，
 *             表格里如实显示「来源缺失」，不拿别的字段凑。
 */
const API = '/api/tnet/supplier-comparison';

const money = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `¥${n.toLocaleString('zh-CN', {maximumFractionDigits: 2})}`;
};
const num = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  return Number.isFinite(n) ? String(n) : '—';
};

export default function SupplierComparison() {
  const [list, setList] = useState([]);
  const [meta, setMeta] = useState(null); // {summary, note, total}
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [materialCode, setMaterialCode] = useWorkspaceState('sc.material.v1', '');
  const [supplierId, setSupplierId] = useWorkspaceState('sc.supplier.v1', '');

  const load = useCallback(async (kw) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({page: '1', pageSize: '20'});
      if (kw && kw.trim()) qs.set('keyword', kw.trim());
      const res = await fetch(`${API}?${qs}`, {headers: {Accept: 'application/json'}});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const items = Array.isArray(body?.items) ? body.items : [];
      setList(items);
      setMeta({summary: body?.summary ?? null, note: body?.note ?? '', total: body?.total ?? items.length});
    } catch (e) {
      setError((e && e.message) || '加载失败');
      setList([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load('');
  }, [load]);

  const current = useMemo(() => {
    if (!list.length) return null;
    return list.find((m) => m.materialCode === materialCode) || list[0];
  }, [list, materialCode]);

  const quotes = current?.quotes ?? [];
  const currentQuote = quotes.find((q) => q.supplierId === supplierId) || quotes[0] || null;
  const spread = quotes.length > 1
    ? Number(quotes[quotes.length - 1].unitPrice) - Number(quotes[0].unitPrice)
    : null;

  return <main className="oc-preview supplier-comparison">
    <header>
      <div>
        <p>采购工作台 / 供应商询价</p>
        <h1>比较供应商报价</h1>
        <span>按物料看多家供应商报价，标出最低价与价差；到货日与报价有效期现有数据没有源，不填。</span>
      </div>
      <a href="#purchase-journey">返回采购跟进</a>
    </header>

    {error && <section className="oc-card" role="alert">
      <h2>真实数据未取到</h2>
      <p>{error} —— 本页不展示任何本地占位报价，避免把固定内容误当成供应商报价。</p>
      <button type="button" className="supplier-row-choice" onClick={() => load(keyword)}>重新加载</button>
    </section>}

    {!error && <>
      <section className="oc-order">
        <div><span>采购物料</span><strong>{current ? (current.materialName || current.materialCode) : '—'}</strong><small>{current?.spec || '规格来源缺失'}</small></div>
        <div><span>候选供应商</span><strong>{quotes.length}</strong><small>同一物料多家报价</small></div>
        <div><span>最低报价</span><strong>{current ? money(current.lowestPrice) : '—'}</strong><small>{current?.bestSupplierName || '—'}</small></div>
      </section>

      <div className="oc-columns">
        <section className="oc-card">
          <h2>供应商报价</h2>
          <p>选择供应商查看报价详情；只有一家报价时无从比价，如实标出。</p>

          <label>物料
            <select value={current?.materialCode || ''} onChange={(e) => { setMaterialCode(e.target.value); setSupplierId(''); }}>
              {list.length === 0 && <option value="">（无数据）</option>}
              {list.map((m) => <option value={m.materialCode} key={m.materialCode}>
                {m.materialName || m.materialCode} · {m.materialCode}
              </option>)}
            </select>
          </label>

          <label>按物料名/编码查
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') load(keyword); }}
              placeholder="如 700006、电泳" />
          </label>

          <table className="supplier-comparison-table">
            <thead><tr><th>供应商</th><th>报价单价</th><th>预计到货</th></tr></thead>
            <tbody>
              {quotes.map((q) => <tr key={q.supplierId}>
                <td data-label="供应商">
                  <button type="button" className="supplier-row-choice"
                    aria-pressed={currentQuote?.supplierId === q.supplierId}
                    onClick={() => setSupplierId(q.supplierId)}>
                    {q.supplierName || q.supplierId}{currentQuote?.supplierId === q.supplierId ? ' · 已选择' : ' · 查看'}
                  </button>
                </td>
                <td data-label="报价单价">{money(q.unitPrice)}</td>
                <td data-label="预计到货"><span className="oc-missing">来源缺失</span></td>
              </tr>)}
              {!loading && quotes.length === 0 && <tr><td colSpan={3}>该物料暂无报价记录。</td></tr>}
            </tbody>
          </table>
          <small>以上为独立核对报价，不会选择或提交采购供应商。</small>
        </section>

        <section className="oc-card">
          <h2>{currentQuote ? (currentQuote.supplierName || currentQuote.supplierId) : '未选择供应商'}</h2>
          <table><tbody>
            <tr><td>报价单价</td><td>{currentQuote ? money(currentQuote.unitPrice) : '—'}</td></tr>
            <tr><td>计价单位</td><td>{current?.unit || '来源缺失'}</td></tr>
            <tr><td>报价行数</td><td>{currentQuote ? num(currentQuote.lineCount) : '—'}</td></tr>
            <tr><td>与最低价差</td><td>{spread === null ? '—' : money(spread)}</td></tr>
            <tr><td>预计到货</td><td><span className="oc-missing">来源缺失</span></td></tr>
          </tbody></table>
          <div className="oc-next">
            <strong>采购跟进</strong>
            <p>{currentQuote && current?.bestSupplierId === currentQuote.supplierId
              ? '这家是该物料当前最低价；正式采购前仍要核交期与价格条件。'
              : '这家不是最低价；差价见上，正式采购前分别确认供应商、交期与价格条件。'}</p>
            <p>现有数据没有「报价有效期」和「预计到货日」，不推测。</p>
          </div>
          <a href="#purchase-order">查看采购单工作区 →</a>
        </section>
      </div>
    </>}

    <p className="oc-source-note">
      {loading ? '正在读取…' : (meta?.note || `共 ${meta?.total ?? 0} 个有报价的物料`)}
    </p>
  </main>;
}
