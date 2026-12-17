// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68）：原来这页写死「发货单 FH-2026-020 / 客户恒广装备 / 成品批次 FG-2026-031 /
// 6063 铝型材 A-01 / 需发 60 支 / 成品仓 B-02 现存 100 支」，拣货库位与核对项也按这套假数据写。
// 现在改成从真库取待发成品批次（page/warehouseJourney?status=PARTIAL_DELIVERED，实测 1,289 行有未发量），
// 拣货库位 = 物料所属部门仓，需发数量 = 未发量，现存 = 成品结存。
import React, {useEffect, useState} from 'react';
import './shippingPick.css';

const API = '/api/tnet/page/warehouseJourney?page=1&pageSize=6&status=PARTIAL_DELIVERED';

export default function ShippingPick({onBack}){
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState('');
  const [quantity, setQuantity] = useState('');
  const [preview, setPreview] = useState(false);
  const [checks, setChecks] = useState([]);

  useEffect(() => {
    let alive = true;
    fetch(API, {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        const list = (d?.rows || []).filter((x) => Number(x.pendingDelivery) > 0);
        setRows(list);
        if (list[0]) setPicked(list[0].id);
      })
      .catch((e) => { if (alive) { setError(String(e?.message || e)); setRows([]); } });
    return () => { alive = false; };
  }, []);

  const list = rows || [];
  const current = list.find((x) => x.id === picked) || list[0] || null;
  const need = current ? Number(current.pendingDelivery) : 0;
  const stock = current ? Number(current.finishedStock) : 0;
  const unit = current ? current.unit : '';
  const maxPick = Math.min(need, stock > 0 ? stock : need);
  const value = Number(quantity);
  const valid = quantity.trim() !== '' && Number.isInteger(value) && value > 0 && value <= maxPick;
  const toggle = (id) => setChecks((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  const num = (v) => Number(v || 0).toLocaleString('zh-CN', {maximumFractionDigits: 2});

  const checkItems = current ? [
    ['location', `${current.warehouseName} 库位`],
    ['batch', `物料批次 ${current.sku}`],
    ['quantity', `实物数量与包装（需发 ${num(need)} ${unit}）`],
  ] : [];

  return <main className="shipping-pick-demo">
    <header className="sp-head"><div><p>仓储工作台 / 发货拣配</p><h1>发货拣配预览</h1><span>按库里有未发量的成品批次核对品种、库位与拟拣数量。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#warehouse-journey')}>返回仓储跟进</button></header>

    <section className="sp-summary">
      <div><span>成品批次</span><strong>{current ? current.sku : '…'}</strong><small>{current ? (current.productName || '未命名物料') : '读取中'}</small></div>
      <div><span>所属仓库</span><strong>{current ? current.warehouseName : '…'}</strong><small>按物料 × 部门仓聚合</small></div>
      <div><span>需发 / 现存</span><strong>{current ? `${num(need)} / ${num(stock)} ${unit}` : '…'}</strong><small>{current && stock <= 0 ? '成品结存不足，需先确认来源' : '需发量 = 订单未发量'}</small></div>
    </section>
    <p className="sp-note">现有数据口径：待发批次来自成品库存与订单未发量的差（status=PARTIAL_DELIVERED）。拟拣只是拣配计划，不提交发货、不扣减库存，也不代表已出库。</p>

    {error && <p role="alert" className="sp-note">待发批次读取失败：{error}。本页不展示任何示例发货单。</p>}
    {!error && rows && list.length === 0 && <p role="status" className="sp-note">当前没有带未发量的成品批次。</p>}

    <div className="sp-grid">
      <section className="sp-panel">
        <h2>选择批次并填写拟拣数量</h2>
        <p>同一物料可能出现在多个部门仓，拣货前要确认是哪一个仓。</p>
        <div className="sp-batches">
          {list.map((item) => <button type="button" key={item.id} aria-pressed={!!current && current.id === item.id} onClick={()=>{setPicked(item.id); setPreview(false); setChecks([]); setQuantity('');}}>
            <strong>{item.productName || item.sku}</strong>
            <small>{item.sku} · {item.warehouseName} · 需发 {num(item.pendingDelivery)} {item.unit}</small>
          </button>)}
        </div>
        <label className="sp-field">拟拣数量（{unit || '单位'}）<input type="number" min="1" max={maxPick || undefined} value={quantity} onChange={(e)=>{setQuantity(e.target.value); setPreview(false);}} disabled={!current}/></label>
        <p>{current ? `本批需发 ${num(need)} ${unit}，成品结存 ${num(stock)} ${unit}；可在 1 至 ${num(maxPick)} 之间试填。` : '先选一个批次。'}</p>
        <div className="sp-checklist"><strong>拣货前核对</strong>
          <p>当前页面已查看 {checks.length} / {checkItems.length} 项</p>
          {checkItems.map(([id,label])=><label key={id}><input type="checkbox" checked={checks.includes(id)} onChange={()=>toggle(id)}/>{label}</label>)}
          <small>勾选只记录本次页面核对，不代表已完成出库。</small>
        </div>
        <button className="sp-primary" type="button" disabled={!current} onClick={()=>setPreview(true)}>预览拣配</button>
        {preview && !valid && <div className="sp-warning" role="alert">请输入 1 至 {num(maxPick)} 的整数数量（单位 {unit}）。</div>}
      </section>

      <section className="sp-panel" aria-live="polite"><h2>拣配预览</h2>
        {preview && valid && current ? <>
          <p>请核对拟拣数量和批次。</p>
          <dl className="sp-facts">
            <div><dt>成品批次</dt><dd>{current.sku}</dd></div>
            <div><dt>物料名称</dt><dd>{current.productName || '未命名'}</dd></div>
            <div><dt>现有结存</dt><dd>{num(stock)} {unit}</dd></div>
            <div><dt>拣货库位</dt><dd>{current.warehouseName}</dd></div>
            <div><dt>需发数量</dt><dd>{num(need)} {unit}</dd></div>
            <div><dt>拟拣数量</dt><dd>{num(value)} {unit}</dd></div>
            <div><dt>拣后仍需发</dt><dd>{num(need - value)} {unit}</dd></div>
            <div><dt>已查看核对</dt><dd>{checks.length} 项</dd></div>
          </dl>
          <p>预览不提交发货、不扣库存；实际出库要在发货工作区按发货单办理。</p>
        </> : <p>{current ? '填写拟拣数量后预览。' : '先选一个批次。'}</p>}
      </section>
    </div>
  </main>;
}
