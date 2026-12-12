// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';
import './qualityJourney.css';
import {useQualityCaseSummary} from '../complaintJourneyVisual/useComplaintReal';

const steps=[
  {
    id:'inspection',number:'01',name:'检验记录',state:'无记录',tone:'info',
    owner:'检验员',title:'查看来料检验记录',
    facts:[['核对内容','检验单 / 样品 / 实测值'],['当前状态','真库检验结果 0 行，没有可核对的实测值'],['责任岗位','检验员记录 · 质量负责人判定']],
    records:[],
    boundary:'测量记录只保存实测值，不生成质量结论；判定由质量负责人复核后另行办理。',
    href:'#inspection-samples-demo',action:'查看检验工作区',
  },
  {
    id:'isolation',number:'02',name:'隔离确认',state:'无记录',tone:'info',
    owner:'仓管',title:'收货批次隔离记录',
    facts:[['核对内容','收货批次 / 隔离位置 / 库存用途'],['当前状态','隔离与放行记录 0 条'],['责任岗位','仓管核对 · 质量岗位复核']],
    records:[],
    boundary:'暂收不等于已入库；隔离数量核对完成前，库存用途状态不更新。',
    href:'#warehouse',action:'查看收货工作区',
  },
  {
    id:'disposition',number:'03',name:'质量处置',state:'无记录',tone:'info',
    owner:'质量负责人',title:'不合格批次处置单',
    facts:[['核对内容','不合格判定 / 拟分量 / 让步依据'],['当前状态','处置决定 0 条'],['责任岗位','质量负责人处置 · 客户跟单核对']],
    records:[],
    boundary:'拟分量不等于处置结论；让步使用未获客户与质量双签，不代表已放行。',
    href:'#quality',action:'查看隔离与处置',
  },
  {
    id:'inventory',number:'04',name:'库存核对',state:'无记录',tone:'info',
    owner:'仓管',title:'批次库存用途记录',
    facts:[['核对内容','库存状态 / 可用数量 / 来源单据'],['当前状态','库存余额只有 1 行 LEGACY 占位'],['责任岗位','仓管核对 · 质量放行后更新']],
    records:[],
    boundary:'放行前可用数量保持 0；质量放行后才更新库存用途。',
    href:'#inventory',action:'查看库存工作区',
  },
];

// 编造的关联单据（检验单/隔离/采样/测量/异常/处置/免检/客诉 共 15 条，含假单号与假人名）已按用户要求删除：
// 真库检验结果、质量案件、不合格记录都是 0 条。
const related=[];

const statusOptions=['全部状态','已测待判','位置待核','待补测','待处置','待双签','待客户回复','待放行','已采样','现行版本'];

export default function QualityJourney({onOpen,onBack}){const real=useQualityCaseSummary();
  const [selected,setSelected]=useWorkspaceState('quality-journey-selected','inspection');
  const [keyword,setKeyword]=useState('');
  const [status,setStatus]=useState('全部状态');
  const [type,setType]=useState('全部类型');
  const [reviewDrafts,setReviewDrafts]=useWorkspaceState('quality-journey-review-drafts',{});
  const current=steps.find(step=>step.id===selected)||steps[0];
  const reviewDraft=reviewDrafts[current.id];
  const setReviewDraft=action=>setReviewDrafts(previous=>({...previous,[current.id]:action}));
  const types=['全部类型',...new Set(related.map(r=>r.type))];
  const rows=related.filter(r=>
    (status==='全部状态'||r.state===status)
    &&(type==='全部类型'||r.type===type)
    &&(!keyword.trim()||`${r.no}${r.object}${r.owner}`.includes(keyword.trim()))
  );
  const open=(href)=>{
    onOpen?.(href.slice(1));
    window.location.hash=href;
  };
  const pick=(id)=>{setSelected(id);if(window.matchMedia('(max-width:700px)').matches)requestAnimationFrame(()=>document.getElementById('quality-journey-detail')?.scrollIntoView({behavior:'smooth',block:'start'}));};
  return <main className="oj qj-ui">
    <header className="oj-header">
      <div><p>质量工作台 / 来料质量跟进</p><h1>来料质量与处置跟进</h1><span className="qj-header-state"><i className="qj-dot" data-tone="info"/>真库：检验单 {real?real.inspections:"—"} 张 · 检验结果 {real?real.inspectionResults:"—"} 行 · 质量案件 {real?real.cases:"—"} 条</span></div>
      <button type="button" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button>
    </header>

    <section className="oj-order" aria-label="来料批次概况"><div><span>检验单</span><strong>{real?real.inspections:"—"}</strong><small>张（inspection）</small></div><div><span>检验结果</span><strong>{real?real.inspectionResults:"—"}</strong><small>行（inspection_result）</small></div><div><span>质量案件</span><strong>{real?real.cases:"—"}</strong><small>条（quality_case）</small></div><div><span>不合格记录</span><strong>{real?real.nonconformances:"—"}</strong><small>条（nonconformance）</small></div></section>

    <section className="oj-journey" aria-label="批次办理环节">
      <header><div><h2>批次办理进度</h2><p>选择环节查看该环节的记录与明细</p></div><span>检验 → 仓储 → 质量 → 库存</span></header>
      <nav aria-label="来料质量办理环节">{steps.map(step=><button type="button" key={step.id} aria-pressed={current.id===step.id} onClick={()=>pick(step.id)}><b>{step.number}</b><span><strong>{step.name}</strong><small>{step.owner}</small></span><em className="qj-badge" data-tone={step.tone}>{step.state}</em></button>)}</nav>
    </section>

    <section id="quality-journey-detail" className="oj-detail qj-detail" aria-live="polite">
      <header className="qj-detail-head">
        <div><span className="qj-docno">{current.docNo}</span><h2>{current.title}</h2></div>
        <span className="qj-badge" data-tone={current.tone}>{current.state}</span>
      </header>
      <dl className="qj-head-meta">
        <div><dt>责任岗位</dt><dd>{current.owner}</dd></div>
        <div><dt>要求完成</dt><dd>{current.due}</dd></div>
        <div><dt>来源环节</dt><dd>{current.number} {current.name}</dd></div>
      </dl>
      <dl className="qj-fieldgrid">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="qj-table-head"><h3>办理明细</h3><span>共 {current.records.length} 条</span></div>
      <div className="qj-table-wrap"><table className="qj-table"><thead><tr><th>单据／对象号</th><th>对象</th><th>数量</th><th>状态</th><th>责任岗位</th><th>操作</th></tr></thead><tbody>{current.records.length?current.records.map(r=><tr key={r.no}>
        <td data-label="单据／对象号"><strong>{r.no}</strong></td><td data-label="对象">{r.object}</td><td data-label="数量">{r.qty}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td><td data-label="责任岗位">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>open(r.href)}>打开 →</button></td>
      </tr>):(<tr><td colSpan={7}>当前没有质量关联单据：检验结果、质量案件与不合格记录都是 0 条。</td></tr>)}</tbody></table></div>
      <p className="qj-hint">{current.boundary}</p>
      <footer className="qj-actions">
        <button type="button" onClick={()=>setReviewDraft('已保存业务核对草稿')}>保存核对草稿</button>
        <button type="button" onClick={()=>setReviewDraft('拟提交复核')}>预览提交复核</button>
        {current.id!=='inspection'&&<button type="button" onClick={()=>setReviewDraft('拟退回上一环节')}>预览退回</button>}
        <button type="button" className="qj-primary" onClick={()=>open(current.href)}>{current.action} →</button>
      </footer>
      {reviewDraft&&<p role="status" className="qj-hint">{current.docNo} · {reviewDraft} · 原办理状态：{current.state}</p>}
      {current.id!=='inspection'&&<p className="qj-hint">工作区链接用于查看独立案例。本批记录以上方单据和明细为准。</p>}
    </section>

    <section className="qj-related" aria-label="关联单据">
      <header className="qj-related-head"><div><h2>关联单据</h2><span>共 {rows.length} 条 · 按单号分别打开</span></div><button type="button" onClick={()=>window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:'quality'}))}>打开质量协作群</button></header>
      <div className="qj-filter">
        <label>单号／对象<input value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="输入单号或岗位"/></label>
        <label>类型<select value={type} onChange={e=>setType(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
        <label>状态<select value={status} onChange={e=>setStatus(e.target.value)}>{statusOptions.map(t=><option key={t}>{t}</option>)}</select></label>
        <button type="button" onClick={()=>{setKeyword('');setStatus('全部状态');setType('全部类型');}}>重置</button>
      </div>
      <div className="qj-table-wrap"><table className="qj-table"><thead><tr><th>单据号</th><th>类型</th><th>对象</th><th>状态</th><th>责任岗位</th><th>操作</th></tr></thead><tbody>{rows.map(r=><tr key={r.no}>
        <td data-label="单据号"><strong>{r.no}</strong></td><td data-label="类型">{r.type}</td><td data-label="对象">{r.object}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td><td data-label="责任岗位">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>open(r.href)}>打开 →</button></td>
      </tr>)}</tbody></table></div>
      {rows.length===0&&<p className="qj-empty">当前条件下没有关联单据。<button type="button" onClick={()=>{setKeyword('');setStatus('全部状态');setType('全部类型');}}>清除条件</button>后查看全部 {related.length} 条。</p>}
    </section>
  </main>;
}
