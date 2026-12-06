// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './warehouseMobileReceivingDemo.css';

export default function WarehouseMobileReceivingDemo() {
  const [step, setStep] = useState(0);
  const [quantity, setQuantity] = useState('48');
  return <main className="wmr-page"><header className="wmr-header"><div><p>仓储现场 / 移动收货</p><h1>移动来料收货</h1><span>扫到货单核对实物，填写本次到货数量并预览暂收记录。</span></div><a href="#warehouse-journey">返回仓储跟进</a></header>
    <div className="wmr-notice">以下为本页业务资料；暂收数量不代表可用库存，也不登记收货。</div>
    <div className="wmr-layout"><section className="wmr-phone"><div className="wmr-phone-head"><span>现场收货</span><b>暂收</b></div><div className="wmr-steps"><span className={step===0?'active':''}>1 核对到货</span><span className={step===1?'active':''}>2 查看暂收</span></div>
      {step===0?<><h2>核对到货</h2><p>到货单 DH-2026-052 · 华盛铝业</p><div className="wmr-product"><small>供应商 · 华盛铝业</small><strong>6063 铝型材 A-01</strong><span>计划到货 50 支 · 暂收区 A-02</span></div><label htmlFor="wmr-quantity">本次到货数量（支）</label><div className="wmr-input"><input id="wmr-quantity" type="number" min="0" value={quantity} onChange={e=>setQuantity(e.target.value)} inputMode="numeric"/><span>支</span></div><p className="wmr-remain">计划 50 支 · 本次 {quantity===''?'未填写':`${quantity} 支`} · 计划剩余 {quantity!==''&&Number.isFinite(Number(quantity))?50-Number(quantity):'—'} 支</p><label>暂收区域</label><div className="wmr-zone">来料暂收区 A-02</div><button type="button" disabled={!quantity||Number(quantity)<0} onClick={()=>setStep(1)}>预览暂收记录</button></>:<><h2>暂收记录预览</h2><p>本批将暂存 A-02，待质量检验</p><div className="wmr-success">✓ 数量已填写，等待仓储核对与质量检验</div><dl><div><dt>到货单</dt><dd>DH-2026-052</dd></div><div><dt>供应商与物料</dt><dd>华盛铝业 · 6063 铝型材 A-01</dd></div><div><dt>计划到货</dt><dd>50 支</dd></div><div><dt>本次到货</dt><dd>{quantity} 支</dd></div><div><dt>暂收区域</dt><dd>来料暂收区 A-02</dd></div><div><dt>质量状态</dt><dd>待质量检验 · 质量 王工</dd></div><div><dt>库存状态</dt><dd>暂收 · 不计入可用</dd></div></dl><button type="button" onClick={()=>setStep(0)}>返回修改</button></>}
    </section><section className="wmr-context"><p className="wmr-eyebrow">现场收货顺序</p><h2>先核对实物，再交质量检验</h2><p>仓管员核对到货单与实物后填写本次到货数量；质量检验和正式入库分别在各自环节办理，检验完成前这批数量不计入可用库存。</p><div className="wmr-info"><b>现场提示</b><p>计划到货 50 支，本次实到可修改；预览只用于数量核对，不生成暂收单。</p></div><a href="#warehouse-receiving-demo">查看桌面收货页面 →</a></section></div></main>;
}
