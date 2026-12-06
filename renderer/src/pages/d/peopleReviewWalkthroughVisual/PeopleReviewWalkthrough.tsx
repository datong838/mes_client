// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './peopleReviewWalkthrough.css';

const stages = [
  {id:'people',label:'人员与任职',role:'人事专员',title:'查看人员和岗位资料',detail:'查看人员资料、部门、岗位及任职信息。',facts:['人员资料','部门与岗位','任职信息'],href:'#people',action:'进入人员工作区'},
  {id:'source',label:'工资来源',role:'人事 / 薪资专员',title:'查看工资来源与草算',detail:'查看工资项目、来源资料和草算对照。',facts:['工资期间','工资组成','来源资料待核'],href:'#payroll-calculation',action:'进入工资计算'},
  {id:'review',label:'审核与支付',role:'人事 / 财务',title:'查看工资审核与支付核实',detail:'分别查看工资审核、发布和实际支付状态。',facts:['审核与发布','支付批次','实际结果待核'],href:'#payroll-review-demo',action:'查看工资审核对照'},
  {id:'appeal',label:'本人疑问',role:'员工本人',title:'查看本人工资与问题草稿',detail:'查看参考本人工资条，并预览需要核对的问题。',facts:['本人工资组成','支付状态','问题草稿'],href:'#payslip-appeal-demo',action:'查看本人疑问对照'},
];

export default function PeopleReviewWalkthrough() {
  const [selected,setSelected] = useState('people');
  const current = stages.find(item=>item.id===selected);
  return <main className="prw-page">
    <header className="prw-header"><div><p>业务路线 / 人员与薪资</p><h1>从人员资料到工资核对</h1><span>按岗位查看任职、工资来源、审核支付和本人疑问。</span></div><a href="#review-walkthrough">返回业务路线</a></header>
    <div className="prw-notice">本路线为业务对照；各页面资料独立，进入后需重新选择人员或期间，不表示数据已自动关联。</div>
    <section className="prw-summary"><div><span>查看范围</span><strong>人员与薪资</strong><small>四个代表环节</small></div><div><span>参与岗位</span><strong>人事、财务、员工本人</strong><small>分别查看各自资料</small></div><div><span>资料说明</span><strong>独立对照</strong><small>不自动带入单据或人员</small></div></section>
    <div className="prw-layout"><section className="prw-card"><h2>业务环节</h2><p>选择一个环节查看重点。</p><div className="prw-options" aria-label="人员薪资业务环节">{stages.map((item,index)=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{String(index+1).padStart(2,'0')}　{item.label}</span><small>{item.role}</small></button>)}</div></section>
      <section className="prw-card prw-detail" aria-live="polite"><div className="prw-detail-head"><div><p className="prw-kicker">{current.label} / {current.role}</p><h2>{current.title}</h2></div><span>页面查看</span></div><p className="prw-description">{current.detail}</p><h3>查看重点</h3><ul>{current.facts.map(item=><li key={item}>{item}</li>)}</ul><div className="prw-next"><strong>进入后请重新选择资料</strong><p>各页面使用独立对照，不会自动带入人员或工资期间。</p><a href={current.href}>{current.action} →</a></div></section></div>
  </main>;
}
