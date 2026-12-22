// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './quoteAdoption.css';

// 2026-12-10 Q68：原来两行产品是编造的（报价单号、两种产品、单价与采纳量）。
// 实测 customer_quote 0 张 —— 一张报价单都没有，客户采纳无从发生；只保留「选择 → 预览」的规则。
const EMPTY_LINES=[];
const fmtN=(v)=>Number(v||0).toLocaleString('zh-CN');
export default function QuoteAdoption({onBack}){
 const [quotes,setQuotes]=React.useState(null),[loadErr,setLoadErr]=React.useState('');
 React.useEffect(()=>{let alive=true;fetch('/api/tnet/page/finance-reality-summary',{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(alive)setQuotes(d?.summary||null);}).catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
  return()=>{alive=false;};},[]);
 const lines=EMPTY_LINES;
 const [chosen,setChosen]=useState([]),[preview,setPreview]=useState(false),[amounts,setAmounts]=useState({});const selected=lines.filter(item=>chosen.includes(item.id));
 const valid=item=>/^\d+$/.test(amounts[item.id])&&Number(amounts[item.id])>0&&Number(amounts[item.id])<=parseInt(item.quantity,10);const ready=selected.length>0&&selected.every(valid);
 const toggle=id=>{setChosen(previous=>previous.includes(id)?previous.filter(item=>item!==id):[...previous,id]);setPreview(false);};
 return <main className="quote-adoption-demo"><header className="qa-head"><div><p>销售工作台 / 报价采纳</p><h1>查看客户拟采纳范围</h1><span>选择报价产品，预览客户拟采纳的数量。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#sales-review-overview')}>返回销售协同</button></header>
 <section className="qa-summary"><div><span>报价单</span><strong>{loadErr?'读取失败':`${fmtN(quotes?.quotes)} 张`}</strong><small>{loadErr?loadErr:`报价行 ${fmtN(quotes?.quoteLines)} 行（customer_quote）`}</small></div><div><span>客户</span><strong>暂无</strong><small>报价单建立后才有客户</small></div><div><span>当前状态</span><strong>无报价可采纳</strong><small>尚未提交</small></div></section><p className="qa-note">本页只查看与暂存草稿，正式办理在工作区完成。</p>
 <div className="qa-grid"><section className="qa-panel"><h2>选择报价产品</h2><p>可选择一项或两项，查看客户拟采纳范围。</p><div className="qa-lines">{!lines.length&&<p role="status">没有报价行可采纳：customer_quote 0 张、报价行 0 行。库里有价格表（物料单价类），但它不是客户报价单，不能替代。</p>}{lines.map(item=><label key={item.id}><input type="checkbox" checked={chosen.includes(item.id)} onChange={()=>toggle(item.id)}/><span><strong>{item.name}</strong><small>报价数量 {item.quantity} · {item.price}</small><small>客户原拟采纳 {item.adopt}</small></span></label>)}</div>{selected.map(item=><label className="qa-amount" key={item.id}>{item.name} 拟采纳数量（{item.quantity.split(' ')[1]}）<input type="number" min="1" max={parseInt(item.quantity,10)} step="1" value={amounts[item.id]} onChange={event=>{const value=event.target.value;setAmounts(previous=>({...previous,[item.id]:value}));setPreview(false);}} />{!valid(item)&&<small>请输入 1 至 {parseInt(item.quantity,10)} 的整数。</small>}</label>)}<button className="qa-primary" type="button" disabled={!ready} onClick={()=>{setPreview(true);if(window.matchMedia("(max-width: 700px)").matches)requestAnimationFrame(()=>document.getElementById("adoption-preview")?.scrollIntoView({behavior:"smooth",block:"start"}));}}>预览采纳范围</button>{!selected.length&&<p role="status">请至少选择一项报价产品。</p>}</section>
 <section id="adoption-preview" className="qa-panel" aria-live="polite"><h2>采纳范围预览</h2>{preview?<><p>客户拟采纳以下产品，数量仍需双方核对。</p><div className="qa-preview">{selected.map(item=><div key={item.id}><strong>{item.name}</strong><span>拟采纳 {amounts[item.id]} {item.quantity.split(' ')[1]} · 剩余 {parseInt(item.quantity,10)-Number(amounts[item.id])} {item.quantity.split(' ')[1]} · {item.price}</span><small>原报价金额 ¥ {parseInt(item.quantity,10)*item.unitPrice} · 拟采纳金额 ¥ {Number(amounts[item.id])*item.unitPrice} · 本次未纳入金额 ¥ {(parseInt(item.quantity,10)-Number(amounts[item.id]))*item.unitPrice}</small></div>)}</div><p><strong>拟采纳合计：¥ {selected.reduce((sum,item)=>sum+Number(amounts[item.id])*item.unitPrice,0)}</strong></p><div className="qa-next"><strong>下一步</strong><p>销售岗位与客户核对产品、数量和价格后，再按实际流程办理。</p></div><small>本页仅作对照，不采纳或生成订单；正式办理在工作区完成。</small></>:<div className="qa-empty"><strong>尚未预览</strong><p>选择报价产品后点击“预览采纳范围”。</p></div>}</section></div></main>;
}
