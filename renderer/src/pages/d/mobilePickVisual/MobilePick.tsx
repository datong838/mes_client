// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68）：原来这页写死两个成品批次（FG-2026-031 铝型材 A-01 · 成品仓 B-02 · 待拣 60 支 ·
// 拟拣 40；FG-2026-032 铝型材 B-02 · B-03 · 30/20），订单还固定成「SO-2026-0431 · 恒广装备」。
// 现在改成从真库取待拣批次：page/warehouseJourney?status=PARTIAL_DELIVERED（实测 1,289 行有未发量），
// 数量与库位都是库里的（成品结存 / 未发量 / 所属部门仓），单位按物料真实单位。
import React, {useEffect, useState} from 'react';
import './mobilePick.css';

const API = '/api/tnet/page/warehouseJourney?page=1&pageSize=8&status=PARTIAL_DELIVERED';

export default function MobilePick({onBack}){
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    let alive = true;
    fetch(API, {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!alive) return;
        const rows = (d?.rows || []).filter((x) => Number(x.pendingDelivery) > 0);
        setData({rows, total: Number(d?.total || 0)});
        if (rows[0]) setSelected(rows[0].id);
      })
      .catch((e) => { if (alive) { setError(String(e?.message || e)); setData({rows: [], total: 0}); } });
    return () => { alive = false; };
  }, []);

  const rows = (data && data.rows) || [];
  const current = rows.find((item) => item.id === selected) || rows[0] || null;
  const quantity = current ? (quantities[current.id] ?? '') : '';
  const pending = current ? Number(current.pendingDelivery) : 0;
  const value = Number(quantity);
  const valid = quantity !== '' && Number.isInteger(value) && value >= 0 && value <= pending;
  const unit = current ? current.unit : '';

  const num = (v) => Number(v || 0).toLocaleString('zh-CN', {maximumFractionDigits: 2});

  return <main className="mobile-pick-demo">
    <header className="mp-head"><div><p>仓储现场 / 发货拣配</p><h1>待拣批次</h1><span>从库里有未发量的成品批次里选一批，核对待拣与拟拣数量。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#warehouse-journey')}>返回仓储跟进</button></header>
    <p className="mp-note">现有数据口径：待拣批次来自成品库存与订单未发量的差（page/warehouseJourney，status=PARTIAL_DELIVERED 共 {data ? num(data.total) : '…'} 行）。拟拣不是实际出库，库存仍按原数量保留。</p>

    <section className="mp-panel">
      <h2>选择成品批次</h2>
      <p>分别查看产品、批次与所属仓库。同一物料可能出现在多个部门仓（按「物料 × 部门」聚合），拣料时要按仓库分开核。数量单位按物料真实单位（kg / 支等）。</p>
      {error && <p role="alert" className="mp-note">待拣批次读取失败：{error}。本页不展示任何示例批次。</p>}
      {!error && data && rows.length === 0 && <p role="status" className="mp-note">当前没有带未发量的成品批次。</p>}
      <div className="mp-options" role="group" aria-label="选择待拣批次">
        {rows.map((item) => {
          const q = quantities[item.id];
          const bad = q !== undefined && q !== '' && (!Number.isInteger(Number(q)) || Number(q) < 0 || Number(q) > Number(item.pendingDelivery));
          return <button type="button" key={item.id} aria-pressed={!!current && current.id === item.id} onClick={()=>setSelected(item.id)}>
            <span>
              <strong>{item.productName || item.sku}</strong>
              <small>{item.sku} · {item.warehouseName}</small>
              <small>拟拣填写：{q !== undefined && q !== '' ? `${q} ${item.unit}${bad ? ' · 数量需核对' : ''}` : '未填写'}</small>
            </span>
            <em>待拣 {num(item.pendingDelivery)} {item.unit}</em>
          </button>;
        })}
      </div>
    </section>

    <section className="mp-panel" aria-live="polite">
      {current ? <>
        <div className="mp-title"><div><p className="mp-kicker">成品批次 {current.sku} · {current.warehouseName}</p><h2>{current.productName || current.sku}</h2></div><span>待拣配</span></div>
        <dl className="mp-facts">
          <div><dt>物料编码</dt><dd>{current.sku}</dd></div>
          <div><dt>存放位置</dt><dd>{current.warehouseName}</dd></div>
          <div><dt>成品结存</dt><dd>{num(current.finishedStock)} {unit}{Number(current.finishedStock) < 0 ? '（在制欠料为负）' : ''}</dd></div>
          <div><dt>待拣数量</dt><dd>{num(current.pendingDelivery)} {unit}</dd></div>
          <div><dt>实际出库</dt><dd>尚未办理</dd></div>
        </dl>
        <label className="mp-quantity">拟拣数量（{unit}）<input type="number" min="0" max={pending} step="any" inputMode="decimal" value={quantity} onChange={(event)=>{const v = event.target.value; setQuantities((prev)=>({...prev, [current.id]: v}));}} placeholder="输入拟拣数量" /></label>
        <div className="mp-preview" role="status"><strong>拟拣预览</strong>
          {valid ? <p>从 {current.warehouseName} 的 {current.sku} 拟拣 {num(value)} {unit}，待拣剩余 {num(pending - value)} {unit}。</p>
            : <p>{quantity === '' ? '请填写拟拣数量。' : Number(quantity) > pending ? '拟拣数量不能超过待拣数量。' : '请填写不小于 0 的整数数量（单位 ' + unit + '）。'}</p>}
          <small>请现场核对产品、批次和数量；拟拣不是实际出库。</small>
        </div>
      </> : <p role="status">{error ? '批次读取失败，无可拣对象。' : '正在读取待拣批次…'}</p>}
    </section>
  </main>;
}
