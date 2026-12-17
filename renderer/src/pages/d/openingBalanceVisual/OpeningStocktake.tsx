// @ts-nocheck — 视觉稿移植（九十四节）+ 2026-12-09 接真数据（列不动，只换数据源）
// 数据源：GET page/opening-stocktake（老库 yearInitStoreForMegerPh，3,235 行，含期初/入/出/结存）
// 口径：仓库/库位取自 station（「仓库1-E8」），批次=ph，物料=wlmc，定尺=iLength，数量=结存 lastQuantity（kg）。
// 材质与金额两列老库无来源 → 保留列但显示「来源缺失」，不填 0（纪律：不编数据）。
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {OpeningPage} from './OpeningPage';
import {CONFIGS} from './openingConfigs';

const API = '/api/tnet/page/opening-stocktake';

/** 端点行 → 页面行（页面列：仓库/库位/批次/物料/材质/定尺/数量/金额） */
function toRows(body) {
  const items = Array.isArray(body?.items) ? body.items : [];
  return items.map((it, i) => ({
    id: i + 1,                       // 行级唯一键用序号（R-11：不用业务单号当 key）
    wh: it.wh ?? null,
    loc: it.loc ?? null,
    batch: it.batch || null,             // 现有批号为 "0"/空 的已由端点置 null
    batchSuspect: !!it.batchSuspect,
    material: it.material || null,
    materialCode: it.materialCode || null,
    mat: null,                       // 现有数据没有材质码
    spec: it.spec ?? null,
    color: it.color ?? null,
    qty: it.qty ?? 0,
    unit: it.unit || 'kg',
    price: null,                     // 现有数据没有单价
    amount: null,                    // 现有数据没有金额
    pcs: null,                       // 现有数据没有支数
    sku: `${it.material || ''}${it.color ? ` / ${it.color}` : ''}`,
    initQty: it.initQty ?? 0,
    inQty: it.inQty ?? 0,
    outQty: it.outQty ?? 0,
  }));
}

/** 明细视图（按规格/色质拆）——同一批账的另一个切面，直接由真数据派生 */
function toDetailRows(rows) {
  return rows.map((r) => ({
    id: r.id, mat: r.mat, spec: r.spec, color: r.color, sku: r.sku,
    batch: r.batch, loc: r.loc, pcs: r.pcs, qty: r.qty, price: r.price,
  }));
}

/** 校验：老库没有「建账批次唯一」这类规则，这里只查数据本身是否可用 */
function realValidate(rows) {
  const issues = [];
  rows.forEach((r) => {
    if (!r.loc) issues.push({row: r.id, level: 'block', msg: '库位缺失（现有数据 station 为空或无法拆分）'});
    if (!(Number(r.qty) > 0)) issues.push({row: r.id, level: 'warn', msg: `结存为 ${r.qty}，期初为 0 或负数，需人工确认`});
    if (!r.material) issues.push({row: r.id, level: 'block', msg: '物料名为空'});
  });
  return issues;
}

/** 汇总：金额无源，明确写「来源缺失」而不是 ¥0 */
function realTotals(rows) {
  const byUnit = rows.reduce((acc, r) => {
    acc[r.unit] = (acc[r.unit] || 0) + Number(r.qty || 0);
    return acc;
  }, {});
  return [
    ['行数', `${rows.length} 行`],
    ['数量合计', Object.entries(byUnit).map(([u, v]) => `${v.toFixed(1)} ${u}`).join(' · ') || '—'],
    ['金额合计', '来源缺失'],
    ['物料数', `${new Set(rows.map((r) => r.materialCode).filter(Boolean)).size} 种`],
  ];
}

export default function OpeningStocktake() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API}?page=1&pageSize=5000`, {headers: {Accept: 'application/json'}});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      setData(toRows(body));
      setMeta(body?.summary ?? null);
    } catch (e) {
      setError((e && e.message) || '加载失败');
      setData([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const config = useMemo(() => {
    const base = CONFIGS.stock;
    if (!data.length) {
      return {...base, rows: [], totals: realTotals, validate: () => []};
    }
    return {
      ...base,
      rows: data,
      // 详情标题原为 `${material} · ${batch}`，批号为空时会显示 null
      main: (r) => `${r.material || '—'} · ${r.batch || '批号—'}`,
      totals: realTotals,
      validate: realValidate,
      detail: {...base.detail, rows: toDetailRows(data)},
      notice: error
        ? `真实数据未取到（${error}）；本页不展示任何本地占位期初。`
        : `数据来自现有数据 yearInitStoreForMegerPh（共 ${meta?.rows ?? data.length} 行 / ${meta?.batches ?? '—'} 个批号 / ${meta?.locations ?? '—'} 个库位${(meta?.rows ?? 0) === data.length ? '，已全部加载' : `，本页显示前 ${data.length} 行`}）。`
          + `数量取结存（kg）；材质、金额两列现有数据没有来源，按「来源缺失」显示，不填 0。`
          + `另有 ${meta?.noStation ?? '—'} 行现有数据未记库位（station 为空），校验时按「库位缺失」标出；批号为空或 0 的行显示「—」。`
          + `签认与撤回为原型交互，不写库；正式建账仍在原系统期初窗体办理。`
          + (loading ? '（读取中…）' : ''),
    };
  }, [data, error, meta, loading]);

  if (loading && !data.length) {
    return <div style={{padding: 24}}>
      <p role="status">正在读取期初物料库存…</p>
    </div>;
  }

  if (error && !data.length) {
    return <div style={{padding: 24}}>
      <p role="alert">真实数据未取到（{error}）；本页不展示任何本地占位期初。</p>
      <button type="button" className="button" onClick={load}>重新加载</button>
    </div>;
  }

  return <OpeningPage config={config} />;
}
