// @ts-nocheck — 视觉稿移植（九十五节）
import React,{useState} from 'react';
import '../orderChangePreviewVisual/orderChangePreview.css';
import './cuttingPreview.css';
const examples={standard:{title:'标准定尺',stock:'6,000 mm',piece:'1,200 mm',count:'4 支',remainder:'1,200 mm'},short:{title:'短料利用',stock:'3,600 mm',piece:'800 mm',count:'4 支',remainder:'400 mm'}};
// 切割计算：把方案 05 §3 的「用量与切割计算」落成可算的一张卡——
// 输入原料长度、成品长度、锯缝、头尾余量、米重；输出可用件数、消耗长度、余料、折重。
// 只做算术与公式展示，不下发切割指令、不生成生产记录。
function CuttingCalc(){
 const [raw,setRaw]=useState(6000),[piece,setPiece]=useState(1200),[kerf,setKerf]=useState(6),[headTail,setHeadTail]=useState(120),[kgm,setKgm]=useState(1.28);
 const num=v=>{const n=Number(v);return Number.isFinite(n)&&n>=0?n:null};
 const r=num(raw),p=num(piece),k=num(kerf),h=num(headTail),g=num(kgm);
 const ready=[r,p,k,h].every(v=>v!==null)&&p+k>0;
 const usable=ready?Math.max(0,Math.floor((r-h)/(p+k))):null;
 const used=ready?usable*(p+k):null;
 const rem=ready?r-h-used:null;
 const weight=ready&&g!==null?(usable*p/1000)*g:null;
 const fmt=(v,d=0)=>v===null?'待填写':v.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
 return <section className="oc-card cutting-calc" aria-label="切割计算">
  <h2>切割计算（含锯缝与头尾）</h2>
  <p>上面的对照没算锯缝；真实备料要算。改任一输入立即重算，输入与公式版本一并留存。</p>
  <div className="cutting-calc-grid">
   <label>原料长度 mm<input value={raw} onChange={e=>setRaw(e.target.value)}/></label>
   <label>成品长度 mm<input value={piece} onChange={e=>setPiece(e.target.value)}/></label>
   <label>锯缝 mm<input value={kerf} onChange={e=>setKerf(e.target.value)}/></label>
   <label>头尾余量 mm<input value={headTail} onChange={e=>setHeadTail(e.target.value)}/></label>
   <label>米重 kg/m<input value={kgm} onChange={e=>setKgm(e.target.value)}/></label>
  </div>
  <table><thead><tr><th>结果</th><th>值</th></tr></thead><tbody>
   <tr><td>可用件数</td><td><strong>{usable===null?'待填写':usable+' 支'}</strong></td></tr>
   <tr><td>消耗长度（含锯缝）</td><td>{ready?fmt(used)+' mm':'待填写'}</td></tr>
   <tr><td>余料</td><td>{ready?fmt(rem)+' mm':'待填写'}</td></tr>
   <tr><td>成品折重</td><td>{weight===null?'待填写':weight.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})+' kg'}</td></tr>
  </tbody></table>
  <div className="oc-next"><strong>公式 v1</strong><p>可用件数 = 向下取整〔(原料长度 − 头尾余量) ÷ (成品长度 + 锯缝)〕；消耗长度 = 可用件数 × (成品长度 + 锯缝)；余料 = 原料长度 − 头尾余量 − 消耗长度。</p></div>
  <small>这是备料测算，不是切割指令；实际切割仍需按原料实长与现场条件复核。</small>
 </section>;
}

export default function CuttingPreview(){const [choice,setChoice]=useState('standard'),[show,setShow]=useState(true),item=examples[choice];return <main className="oc-preview"><header><div><p>产品工程 / 切割方案</p><h1>切割方案</h1><span>本次案例 · 原料、成品及余料明细</span></div><a href="#engineering-journey">返回工程跟进</a></header><section className="oc-order"><div><span>产品</span><strong>铝型材 A-01</strong><small>核对产品</small></div><div><span>方案类型</span><strong>{item.title}</strong><small>独立对照</small></div><div><span>查看内容</span><strong>切割安排</strong><small>供工程与现场沟通</small></div></section><section className="cutting-compare" aria-label="切割方案对照"><h2>切割方案对照</h2><p>选择方案查看原料、目标长度及余料。</p><div className="cutting-compare-scroll"><table><thead><tr><th>方案</th><th>原料长度</th><th>目标长度</th><th>数量</th><th>余料</th><th>操作</th></tr></thead><tbody>{Object.entries(examples).map(([key,value])=><tr key={key}><th>{value.title}</th><td>{value.stock}</td><td>{value.piece}</td><td>{value.count}</td><td>{value.remainder}</td><td><button type="button" aria-pressed={choice===key&&show} onClick={()=>{setChoice(key);setShow(true);}}>{choice===key&&show?'已查看':'查看安排'}</button></td></tr>)}</tbody></table></div><p>对照长度未计锯缝，实际切割前需另行核对。</p></section><div className="oc-columns"><section className="oc-card"><h2>选择方案</h2><p>选择一组预设资料，查看切割安排与剩余长度。</p><label>对照方案<select value={choice} onChange={event=>{setChoice(event.target.value);setShow(false)}}><option value="standard">标准定尺</option><option value="short">短料利用</option></select></label><button type="button" onClick={()=>setShow(true)}>查看切割安排</button><small>对照仅用于画面核对，不执行真实切割或生成生产记录。</small></section><section className="oc-card"><h2>切割安排</h2>{show?<><table><thead><tr><th>切割项目</th><th>数量与单位</th></tr></thead><tbody><tr><td>原料长度</td><td>{item.stock}</td></tr><tr><td>目标长度</td><td>{item.piece}</td></tr><tr><td>对照数量</td><td>{item.count}</td></tr><tr><td>剩余长度</td><td>{item.remainder}</td></tr></tbody></table><div className="oc-next"><strong>现场查看</strong><p>实际切割需结合原料、锯缝和现场要求重新确认。</p></div><a href="#engineering-bundle">查看工程资料 →</a></>:<div className="oc-empty"><strong>选择后查看安排</strong><p>将显示长度、数量和剩余长度。</p></div>}</section></div><div className="oc-columns"><CuttingCalc/></div></main>}
