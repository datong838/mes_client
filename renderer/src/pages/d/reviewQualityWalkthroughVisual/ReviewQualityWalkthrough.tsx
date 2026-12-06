// @ts-nocheck — 视觉稿移植（九十五节）
import React, { useState } from 'react';
import './reviewQualityWalkthrough.css';

const steps = [
 {id:'standard',title:'检验标准',role:'质量工程师',status:'查看适用标准',description:'查看来料检验标准、版本和检查项目。',href:'#quality-standards-demo',action:'查看检验标准'},
 {id:'sample',title:'样品测量',role:'检验员',status:'查看测量记录',description:'分别查看样品测量值，待测量项需继续核对。',href:'#inspection-samples-demo',action:'查看样品测量'},
 {id:'disposition',title:'质量处置',role:'质量负责人',status:'查看处置建议',description:'查看不合格数量、处置选择和后续跟进。',href:'#quality-disposition-split-demo',action:'查看质量处置'},
 {id:'complaint',title:'客诉措施',role:'质量与改进负责人',status:'查看措施进展',description:'查看客户问题、改进措施与后续核查。',href:'#complaint-measures-demo',action:'查看客诉措施'},
];
export default function ReviewQualityWalkthrough({onBack}) {
  const [selected,setSelected]=useState(steps[0].id);
  const current=steps.find(item=>item.id===selected);
  return <main className="review-quality-walkthrough"><header className="rqw-head"><div><p>业务路线 / 质量与改进</p><h1>检验到客诉改进</h1><span>从检验标准、测量到处置与客诉措施，查看代表页面。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#review-walkthrough'}>返回浏览路线</button></header>
    <p className="rqw-notice">各页面使用独立的业务对照，不自动带入单据；进入工作区后请重新选择资料。</p>
    <div className="rqw-layout"><section className="rqw-list" aria-label="质量与改进环节"><h2>跟进环节</h2>{steps.map((item,index)=><button className="rqw-step" type="button" key={item.id} aria-pressed={item.id===selected} onClick={()=>setSelected(item.id)}><span className="rqw-number">{index+1}</span><span><strong>{item.title}</strong><small>{item.role}</small></span><span className="rqw-arrow" aria-hidden="true">›</span></button>)}</section>
    <section className="rqw-detail"><div className="rqw-detail-head"><span>当前查看</span><span className="rqw-status">{current.status}</span></div><h2>{current.title}</h2><p>{current.description}</p><dl><div><dt>跟进岗位</dt><dd>{current.role}</dd></div><div><dt>进入后</dt><dd>在对应页面重新选择单据或对照资料</dd></div></dl><a className="rqw-primary" href={current.href}>{current.action} <span aria-hidden="true">→</span></a><p className="rqw-foot">各环节为独立对照，不代表同一批次或客诉已自动接上。</p></section></div>
  </main>;
}
