// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './blindStocktake.css';

// 2026-12-11 Q83：原来这里是两条写死的盘点行（假库位、假物料、假批次）。
// 真库 inventory_balance 只有 1 行 LEGACY 占位（数量 0），没有可盘点的批次任务 → 不再造行，页面走空态。
const items = [];

export default function BlindStocktake() {
  const [index,setIndex] = useWorkspaceState('blind-stocktake-index',0);
  const [counts,setCounts] = useWorkspaceState('blind-stocktake-counts',{});
  const [preview,setPreview] = useWorkspaceState('blind-stocktake-preview',false);
  const [review,setReview] = useWorkspaceState('blind-stocktake-review',false);
  const current = items[index] || null;
  const value = counts[current?.id] ?? '';
  const valid = value !== '' && Number(value)>=0 && Number.isFinite(Number(value));
  const filledCount = items.filter(item=>counts[item.id]!==undefined&&counts[item.id]!==''&&Number(counts[item.id])>=0&&Number.isFinite(Number(counts[item.id]))).length;
  const changeItem = next => {setIndex(next);setPreview(false);};
  return <main className="bsd-page">
    <header className="bsd-header"><div><p>仓储工作 / 盲盘</p><h1>填写实盘数量</h1><span>盘点单与库位未取得：真库没有可盘点的批次任务，本页不填具体单号与物料。</span></div><a href="#warehouse-journey">返回仓储跟进</a></header>
    <div className="bsd-notice">办理边界；盲盘期间不显示账面数量，填写和预览不提交盘点、不调整库存。</div>
    <div className="bsd-layout"><section className="bsd-card"><div className="bsd-title"><div><p className="bsd-kicker">盘点单（未取得）· 库位（未取得）</p><h2>第 {index+1} 条 / 共 {items.length} 条</h2></div><span>未提交</span></div><dl className="bsd-facts"><div><dt>库位</dt><dd>{current?.location || '未取得'}</dd></div><div><dt>物料</dt><dd>{current?.material || '未取得'}</dd></div><div><dt>批次</dt><dd>{current?.batch || '未取得'}</dd></div><div><dt>盘点人</dt><dd>盘点员（未指定）</dd></div></dl><label className="bsd-input">实盘数量 <span>（{current?.unit || '待核'}）</span><input type="number" min="0" step="any" inputMode="decimal" value={value} onChange={event=>{setCounts(previous=>({...previous,[current.id]:event.target.value}));setPreview(false);}} placeholder="输入现场数得的数量" /></label><button className="bsd-primary" type="button" disabled={!valid} onClick={()=>setPreview(true)}>预览本条盘点</button>{!valid&&<p className="bsd-hint" role="status">{value===''?'本条尚未填写；0 表示实际盘点为零。':'请输入不小于 0 的实盘数量。'}</p>}<div className="bsd-nav"><button type="button" disabled={index===0} onClick={()=>changeItem(index-1)}>上一条</button><button type="button" disabled={index===items.length-1} onClick={()=>changeItem(index+1)}>下一条</button></div><p className="bsd-hint">切换条目或返回本页时，本次填写暂时保留。</p><button type="button" className="bsd-review-toggle" aria-expanded={review} onClick={()=>setReview(open=>!open)}>{review?'收起填写复核':'查看全部填写情况'}</button>{review&&<div className="bsd-review" aria-label="填写复核"><strong>填写复核 · {filledCount}/{items.length} 条已填写</strong><p>{filledCount===items.length?'本次输入已填写，请逐条核对。':`还有 ${items.length-filledCount} 条尚未填写，请继续盘点。`}</p><p>仅查看本次输入，不显示账面数量，也不计算差异；已填数量不等于库存已调整。</p>{items.map((item,i)=>{const count=counts[item.id];const filled=count!==undefined&&count!==''&&Number(count)>=0&&Number.isFinite(Number(count));return <button type="button" key={item.id} aria-current={i===index?'true':undefined} onClick={()=>changeItem(i)}><span>{item.location} · {item.material}</span><strong>{filled?`${count} ${item.unit}`:'尚未填写'}</strong></button>})}</div>}</section>
      <section className="bsd-card bsd-preview" aria-live="polite"><div className="bsd-title"><h2>本条预览</h2><span>未提交</span></div>{preview ? <><dl><div><dt>库位</dt><dd>{current?.location || '未取得'}</dd></div><div><dt>物料 / 批次</dt><dd>{current ? <>{current.material}<br/>{current.batch}</> : '未取得'}</dd></div><div><dt>实盘数量</dt><dd>{value} {current?.unit || ''}</dd></div></dl><div className="bsd-note"><strong>请核对实盘数量</strong><p>预览只用于核对本次填写，不生成盘点记录、不调整库存。</p></div></> : <div className="bsd-empty"><strong>填写后查看预览</strong><p>输入现场实盘数量，再点击“预览本条盘点”。</p></div>}<a href="#stocktake-variance-demo">盲盘提交后查看差异复核 →</a><a href="#stocktake">查看盘点工作区 →</a><small>差异复核页只对照账面与实盘，盘亏待核不等于盘亏；两页资料独立，进入后请重新选择盘点单。</small></section></div>
  </main>;
}
