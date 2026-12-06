// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './engineeringReviewDemo.css';

const items=[
 {id:'spec',name:'产品规格',version:'R6',status:'待核对',detail:'A-01 规格资料已整理，客户要求与尺寸范围待核对。',check:'核对客户确认记录和规格适用版本。',owner:'产品工程师'},
 {id:'route',name:'工序路线',version:'R3',status:'待审阅',detail:'R3 路线包含挤压成型、切料和成品检验三道工序。',check:'核对工序顺序及各工位准备情况。',owner:'工艺负责人'},
 {id:'bom',name:'用料组成',version:'R3',status:'待核对',detail:'R3 用料包括 6063 铝型材、安装支架组件（含支架板与固定螺栓）。',check:'核对物料规格与每套用量。',owner:'产品工程师'},
 {id:'quality',name:'质量依据',version:'待确认',status:'待补充',detail:'检验依据待质量负责人按适用标准补充。',check:'质量岗位补充适用的检验标准与项目。',owner:'质量负责人'},
];
const reviewPoints={spec:['核对图纸标注与客户要求是否一致。','确认本次适用的规格版本和尺寸范围。'],route:['核对挤压、切料、检验的顺序。','确认各工位的准备事项。'],bom:['核对铝型材与支架规格。','核对每套用量及单位。'],quality:['补充适用检验标准和检验项目。','由质量岗位核对适用范围。']};
export default function EngineeringReviewDemo({onBack}){
 const [notes,setNotes]=useState({});const [selected,setSelected]=useState('quality');const [compare,setCompare]=useState(false);const current=items.find(item=>item.id===selected);
 return <main className="engineering-review-demo"><header className="ev-head"><div><p>产品工程 / 工程包审阅</p><h1>A-01 工程包资料查看</h1><span>分别核对规格、工序路线、用料组成与质量依据四类资料，审阅通过后才能整包发布。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#engineering-journey')}>返回工程跟进</button></header>
 <section className="ev-summary"><div><span>产品</span><strong>铝型材 A-01</strong><small>A-01 工程包</small></div><div><span>工程包</span><strong>R3 · 待审阅</strong><small>资料分别核对</small></div><div><span>查看范围</span><strong>4 项资料</strong><small>质量依据待补充</small></div></section><p className="ev-note">以下为当前资料。工程包 R3 尚未发布。</p>
 <section className="ev-panel" aria-label="工程包发布条件">
  <h2>待补质量依据</h2>
  <p>质量负责人需补充检验标准和项目，工程包 R3 方可进入整包审阅。</p>
  <button type="button" onClick={()=>{setSelected('quality');requestAnimationFrame(()=>document.getElementById('engineering-review-detail')?.focus());}}>查看待补的质量依据</button>
 </section>
 <div className="ev-grid"><section className="ev-panel"><h2>工程包资料 · R3 待审阅</h2><p>选择资料查看内容和待核事项，四类资料分别核对。</p><button className="ev-compare-toggle" type="button" aria-expanded={compare} onClick={()=>setCompare(value=>!value)}>{compare?'收起资料对照':'对照全部资料版本与状态'}</button>{compare&&<div className="ev-compare" aria-label="工程包资料对照">{items.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><strong>{item.name}</strong><span>{item.version} · {item.status}</span><small>{item.owner}</small></button>)}</div>}<div className="ev-options" role="group" aria-label="选择工程包资料">{items.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>版本 {item.version} · {item.owner}</small><small>{item.detail}</small>{notes[item.id]?.trim()&&<small>已填写核对草稿</small>}</span><em>{item.status}</em></button>)}</div></section>
 <section id="engineering-review-detail" tabIndex={-1} className="ev-panel" aria-live="polite"><div className="ev-title"><div><p className="ev-kicker">A-01 工程包 · {current.name}</p><h2>{current.name}</h2></div><span className="ev-status">{current.status}</span></div><p>{current.detail}</p><dl className="ev-facts"><div><dt>资料版本</dt><dd>{current.version}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div><div><dt>责任岗位</dt><dd>{current.owner}</dd></div></dl><div className="ev-check"><strong>待核事项</strong><p>{current.check}</p><details key={current.id}><summary>展开{current.name}审阅重点</summary><ul>{reviewPoints[current.id].map(point=><li key={point}>{point}</li>)}</ul></details></div><div className="ev-check"><label>核对记录草稿 · {current.name}<textarea rows="3" value={notes[current.id]||''} onChange={event=>{const value=event.target.value;setNotes(previous=>({...previous,[current.id]:value}));}} placeholder="填写本项资料待核内容" /></label><p>当前记录：{notes[current.id]?.trim()||'尚未填写'}</p><small>核对记录为草稿，不提交审阅。</small></div><div className="ev-related"><strong>查看相关资料</strong><a href="#drawing-spec-demo">查看图纸与规格 →</a><a href="#engineering-bundle">查看工序路线与用料 →</a><small>各页面资料独立，进入后请重新选择产品和资料版本。</small></div><a href="#engineering-journey">查看工程跟进 <span aria-hidden="true">→</span></a></section></div></main>;
}
