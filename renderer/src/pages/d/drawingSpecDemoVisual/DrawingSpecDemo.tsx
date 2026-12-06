// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './drawingSpecDemo.css';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';

const parameters = [
  {id:'thickness',label:'壁厚',value:'1.8 ± 0.2 mm',source:'客户图纸 A-01-03 · 第 3 版',note:'沿型材截面查看壁厚及 ± 0.2 mm 公差，按客户图纸 A-01-03 核对。'},
  {id:'length',label:'定尺长度',value:'6,000 mm',source:'产品规格 A-01 · 第 3 版',note:'查看成品定尺长度，加工前按产品规格 A-01 第 3 版核对。'},
  {id:'surface',label:'表面处理',value:'银白氧化',source:'产品规格 A-01 · 第 3 版',note:'查看表面处理要求，颜色与工艺以产品规格 A-01 第 3 版为准。'},
];

export default function DrawingSpecDemo() {
  const [selected,setSelected] = useWorkspaceState('drawing-a0103-v3-selected','thickness');
  const [showAll,setShowAll] = useState(true);
  const [checked,setChecked] = useWorkspaceState('drawing-a0103-v3-reviewed',[]);
  const current = parameters.find(item=>item.id===selected);
  return <main className="dsd-page">
    <header className="dsd-header"><div><p>产品工程 / 图纸与规格</p><h1>查看图纸与规格参数</h1><span>选择标注查看 A-01-03 第 3 版图纸参数、公差及资料来源，当前由产品工程师核对。</span></div><a href="#engineering-journey">返回工程跟进</a></header>
    <div className="dsd-notice">以下为本页业务资料，不代表实际批准或发布。</div>
    <section className="dsd-product"><div><span>产品</span><strong>铝型材 A-01</strong><small>华辰制造</small></div><div><span>图纸资料</span><strong>A-01-03</strong><small>第 3 版</small></div><div><span>规格资料</span><strong>第 3 版</strong><small>产品工程师待核对</small></div></section>
    <div className="dsd-layout"><section className="dsd-card"><div className="dsd-heading"><div><h2>型材示意图</h2><p>点击标注查看壁厚、定尺长度与表面处理参数。</p></div><span>截面示意 · A-01-03</span></div><div className="dsd-illustration"><svg viewBox="0 0 500 230" role="img" aria-label="铝型材截面示意，标注壁厚与定尺位置"><path d="M72 76 L325 76 L410 125 L156 125 Z" fill="#e3eafa" stroke="#7389b5" strokeWidth="3"/><path d="M72 76 L72 115 L156 165 L156 125 Z" fill="#cddaf1" stroke="#7389b5" strokeWidth="3"/><path d="M156 125 L410 125 L410 165 L156 165 Z" fill="#d5e1f5" stroke="#7389b5" strokeWidth="3"/><path d="M108 95 L325 95 M180 145 L380 145" stroke="#a1b3d4" strokeWidth="3" strokeDasharray="6 5"/></svg><div className="dsd-markers">{parameters.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>{item.label}</button>)}</div></div><p className="dsd-caption">截面示意仅用于说明参数位置，实际尺寸以客户图纸 A-01-03 第 3 版为准。</p></section>
      <section className="dsd-card dsd-detail" aria-live="polite"><p className="dsd-kicker">规格参数 / {current.label}</p><h2>{current.label}要求</h2><div className="dsd-value"><span>参数值</span><strong>{current.value}</strong></div><dl><div><dt>资料来源</dt><dd>{current.source}</dd></div><div><dt>查看说明</dt><dd>{current.note}</dd></div></dl><div className="dsd-review"><button type="button" aria-expanded={showAll} onClick={()=>setShowAll(value=>!value)}>{showAll?'收起全部参数':'并列核对全部参数'}</button>{showAll&&<div className="dsd-review-list">{parameters.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><strong>{item.value}</strong><small>{item.source} · {checked.includes(item.id)?'已查看':'待查看'}</small></button>)}</div>}</div><div className="dsd-next"><strong>查看核对进度</strong><p>已标记 {checked.length} / {parameters.length} 项，供产品工程师核对记录，不替代资料审阅。</p><label><input type="checkbox" checked={checked.includes(current.id)} onChange={event=>setChecked(previous=>event.target.checked?[...previous,current.id]:previous.filter(id=>id!==current.id))}/> 已查看{current.label}及资料来源</label></div><div className="dsd-next"><strong>下一步</strong><p>由产品工程师与 A-01-03 第 3 版图纸、A-01 第 3 版规格逐项核对，核对后交工艺负责人查看路线与用料。</p><a href="#product-specification">查看产品规格工作区案例 →</a><a href="#spec-entry-demo">打开规格填写案例 →</a><a href="#product-version-comparison">查看规格版本对照 →</a><small>这些入口展示规格编制和版本对照的独立案例。本图纸的查看标记在返回后保留。</small></div></section></div>
  </main>;
}
