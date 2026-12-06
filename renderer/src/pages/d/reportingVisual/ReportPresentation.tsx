// @ts-nocheck — 视觉稿移植（八十八节）
import React from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import './sameOrderReport.css';
export default function SameReportPresentation({children}){
 const[layout,setLayout]=React.useState('desktop');
 return <section className="same-report-workspace" data-report-layout={layout}>
  <DesignTool title="报工端形态呈现"><label>报工阅读呈现<select value={layout} onChange={e=>setLayout(e.target.value)}><option value="desktop">专业桌面呈现</option><option value="touch">车间触摸呈现候选</option><option value="mobile">移动任务呈现候选</option></select></label><p>只切换同一任务的排布、字号与触控尺寸，不切账号、岗位、渠道、权限、来源或原结果；换人隔离、扫码、弱网及真实设备条件仍待设计和实证。</p></DesignTool>
  {children}
 </section>;
}
