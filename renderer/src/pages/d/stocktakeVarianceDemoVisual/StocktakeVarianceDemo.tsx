// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './stocktakeVarianceDemo.css';

export default function StocktakeVarianceDemo() {
  const [view,setView] = useState('result');
  return <main className="svd-page">
    <header className="svd-header"><div><p>仓储工作 / 盘点复核</p><h1>查看盘点差异</h1><span>盘点单 PD-2026-018：分别查看盘点结果与差异复核情况。</span></div><a href="#warehouse-journey">返回库存与交付跟进</a></header>
    <div className="svd-notice">查看不提交盘点、不确认差异，也不调整库存。</div>
    <div className="svd-notice svd-assist-row"><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'variance-pending-check'}}));}}>？助手提示</button><small>盘亏待核≠盘亏 的多主题规则</small></div>
    <section className="svd-summary"><div><span>盘点单</span><strong>PD-2026-018</strong><small>原料库 A-01 · 盘点员 周涛</small></div><div><span>物料 / 批次</span><strong>6063 铝棒</strong><small>SH-2026-016 · 原料 A-01</small></div><div><span>当前状态</span><strong>差异待复核</strong><small>原因尚未确认</small></div></section>
    <div className="svd-layout"><section className="svd-card"><h2>选择查看内容</h2><p>盘点结果和复核情况分别查看。</p><div className="svd-options" aria-label="盘点查看视角"><button type="button" aria-pressed={view==='result'} onClick={()=>setView('result')}><span>盘点结果</span><small>账面、实盘和差异</small></button><button type="button" aria-pressed={view==='review'} onClick={()=>setView('review')}><span>差异复核</span><small>查看待核资料和岗位</small></button></div></section>
      <section className="svd-card svd-detail" aria-live="polite"><div className="svd-detail-head"><div><p className="svd-kicker">盘点单 PD-2026-018 / 原料库 A-01</p><h2>{view==='result'?'数量对照':'查看复核事项'}</h2></div><span>差异待复核</span></div>{view==='result' ? <><dl className="svd-values"><div><dt>账面数量</dt><dd>1,000 千克</dd></div><div><dt>实盘数量</dt><dd>990 千克</dd></div><div><dt>差异（实盘 − 账面）</dt><dd>−10 千克</dd></div></dl><div className="svd-note"><strong>差异原因待核</strong><p>−10 千克只是实盘与账面的差额，尚不能据此认定为盘亏；需核对库位、批次和计量单位。</p></div></> : <><div className="svd-description"><strong>复核重点</strong><p>核对库位 A-01、批次 SH-2026-016、计量单位及盘点记录，再确认差异原因。</p></div><dl className="svd-values"><div><dt>复核岗位</dt><dd>仓管 李敏 / 库存负责人 王强</dd></div><div><dt>复核状态</dt><dd>待核对（仓管 李敏）</dd></div><div><dt>库存调整</dt><dd>尚未办理</dd></div></dl><div className="svd-note"><strong>复核与库存调整分别办理</strong><p>确认差异和调整库存是两个动作，本页都不办理。</p></div></>}<a className="svd-link" href="#stocktake">查看盘点工作区 →</a><small className="svd-hint">进入工作区后请重新选择盘点单，页面不会自动带入。</small></section></div>
  </main>;
}
