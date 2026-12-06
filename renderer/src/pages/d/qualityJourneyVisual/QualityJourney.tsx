// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';
import './qualityJourney.css';

const steps=[
  {
    id:'inspection',number:'01',name:'检验记录',docNo:'JY-2026-036',state:'已测待判',tone:'warning',
    owner:'检验员 李岚',due:'11-14 16:00',title:'来料检验单 JY-2026-036',
    facts:[['收货批次','SH-2026-036 · 华源材料'],['来料','6063 铝棒 1,000 千克'],['已测项目','长度、外径（YP-01、YP-02）'],['缺测项','YP-03 长度和外径'],['测量结论','实测已记录，质量判定待复核'],['责任岗位','检验员记录 · 质量负责人判定']],
    records:[
      {no:'YP-01',object:'样品 1 · 长度／外径',qty:'1 件',state:'已测',tone:'success',owner:'检验员 李岚',href:'#inspection-samples-demo'},
      {no:'YP-02',object:'样品 2 · 长度／外径',qty:'1 件',state:'已测',tone:'success',owner:'检验员 李岚',href:'#inspection-samples-demo'},
      {no:'YP-03',object:'样品 3 · 长度／外径',qty:'1 件',state:'待补测',tone:'warning',owner:'检验员 李岚',href:'#inspection-samples-demo'},
    ],
    boundary:'测量记录只保存实测值，不生成质量结论；判定由质量负责人复核后另行办理。',
    href:'#inspection-samples-demo',action:'查看本批样品测量',
  },
  {
    id:'isolation',number:'02',name:'隔离确认',docNo:'SH-2026-036',state:'待核对',tone:'warning',
    owner:'仓管 周敏',due:'11-14 17:30',title:'收货批次 SH-2026-036 隔离记录',
    facts:[['收货批次','SH-2026-036'],['批次数量','1,000 千克'],['隔离位置','待检区（位置待核）'],['库存用途','隔离中，未办理入库'],['当前判定','检验结论未出，不放行'],['责任岗位','仓管核对 · 质量岗位复核']],
    records:[
      {no:'GL-2026-036-1',object:'6063 铝棒 · A 托',qty:'600 千克',state:'位置待核',tone:'warning',owner:'仓管 周敏',href:'#warehouse'},
      {no:'GL-2026-036-2',object:'6063 铝棒 · B 托',qty:'400 千克',state:'位置待核',tone:'warning',owner:'仓管 周敏',href:'#warehouse'},
    ],
    boundary:'暂收不等于已入库；隔离数量核对完成前，库存用途状态不更新。',
    href:'#warehouse',action:'查看收货工作区案例',
  },
  {
    id:'disposition',number:'03',name:'质量处置',docNo:'NG-2026-018',state:'待处理',tone:'danger',
    owner:'质量负责人 陈工',due:'11-15 10:00',title:'不合格批次 NG-2026-018 处置单',
    facts:[['不合格批次','NG-2026-018'],['来料','6063 铝棒'],['外径偏差','超差 0.12 mm（待复核）'],['拟分量','返工 40 · 让步待核 30 · 隔离 30 件'],['让步状态','客户跟单与质量分别核对，尚未获准'],['责任岗位','质量负责人处置 · 客户跟单核对']],
    records:[
      {no:'CZ-2026-018-1',object:'返工 40 件',qty:'40 件',state:'待排产',tone:'info',owner:'计划员 何静',href:'#quality-disposition-split-demo'},
      {no:'CZ-2026-018-2',object:'让步使用 30 件',qty:'30 件',state:'待客户确认',tone:'warning',owner:'客户跟单 吴敏',href:'#quality-exemption-demo'},
      {no:'CZ-2026-018-3',object:'隔离余量 30 件',qty:'30 件',state:'隔离中',tone:'danger',owner:'仓管 周敏',href:'#quality-disposition-preview'},
    ],
    boundary:'拟分量不等于处置结论；让步使用未获客户与质量双签，不代表已放行。',
    href:'#quality',action:'查看隔离与处置案例',
  },
  {
    id:'inventory',number:'04',name:'库存核对',docNo:'KC-2026-036',state:'待核对',tone:'info',
    owner:'仓管 周敏',due:'11-15 12:00',title:'批次 SH-2026-036 库存用途记录',
    facts:[['收货批次','SH-2026-036'],['库存状态','隔离中，用途待核对'],['可用数量','0 千克（未放行）'],['来源单据','SH-2026-036 / JY-2026-036'],['更新条件','质量放行后由仓管办理'],['责任岗位','仓管核对 · 质量放行后更新']],
    records:[
      {no:'KC-2026-036-1',object:'隔离库存 · 待检区',qty:'1,000 千克',state:'不可领用',tone:'danger',owner:'仓管 周敏',href:'#inventory'},
      {no:'KC-2026-036-2',object:'可用库存 · 6063 铝棒',qty:'0 千克',state:'待放行',tone:'info',owner:'质量负责人 陈工',href:'#inventory'},
    ],
    boundary:'测量、判定、放行由不同岗位分别办理；放行前该批保持隔离，可用数量记 0。',
    href:'#inventory',action:'查看库存工作区案例',
  },
];

const related=[
  {no:'JY-2026-036',type:'来料检验',object:'SH-2026-036 · 6063 铝棒',state:'已测待判',tone:'warning',owner:'检验员 李岚',href:'#inspection-samples-demo'},
  {no:'SH-2026-036',type:'收货隔离',object:'华源材料 · 1,000 千克',state:'位置待核',tone:'warning',owner:'仓管 周敏',href:'#warehouse'},
  {no:'CY-2026-036',type:'采样安排',object:'YP-01～YP-03 三件样品',state:'已采样',tone:'success',owner:'检验员 李岚',href:'#inspection-sampling-arrangement-demo'},
  {no:'CL-2026-036',type:'测量复核',object:'长度／外径实测值',state:'YP-03 缺测',tone:'warning',owner:'质量负责人 陈工',href:'#inspection-measurement-review-demo'},
  {no:'FC-2026-036',type:'初测复测',object:'YP-03 外径',state:'待补测',tone:'warning',owner:'检验员 李岚',href:'#inspection-retest-demo'},
  {no:'BZ-2026-008',type:'检验标准',object:'6063 铝棒外径公差',state:'现行版本',tone:'success',owner:'文控 孙倩',href:'#quality-standards-demo'},
  {no:'NG-2026-018',type:'质量异常',object:'外径超差 0.12 mm',state:'待处置',tone:'danger',owner:'质量负责人 陈工',href:'#quality-exception-journey'},
  {no:'CZ-2026-018',type:'分量处置',object:'返工 40 · 让步 30 · 隔离 30',state:'待双签',tone:'warning',owner:'质量负责人 陈工',href:'#quality-disposition-split-demo'},
  {no:'CZ-2026-018-C',type:'处置草稿',object:'不合格处置意见',state:'未提交',tone:'info',owner:'质量负责人 陈工',href:'#nonconforming-disposition-draft-demo'},
  {no:'MJ-2026-006',type:'免检范围',object:'华源材料 · 常规批次',state:'范围待确认',tone:'info',owner:'客户跟单 吴敏',href:'#quality-exemption-demo'},
  {no:'KS-2026-021',type:'客户问题',object:'外径偏差客诉',state:'措施跟进中',tone:'warning',owner:'客户跟单 吴敏',href:'#complaint-journey'},
  {no:'CS-2026-021',type:'客诉措施',object:'复测与换货安排',state:'待客户回复',tone:'warning',owner:'客户跟单 吴敏',href:'#complaint-measures-demo'},
  {no:'CG-2026-018',type:'采购到货',object:'华源材料 · 8,000 千克',state:'差异待核',tone:'warning',owner:'采购员 赵鹏',href:'#purchase-journey'},
  {no:'KC-2026-036',type:'库存用途',object:'隔离中 · 可用 0 千克',state:'待放行',tone:'info',owner:'仓管 周敏',href:'#inventory'},
];

const statusOptions=['全部状态','已测待判','位置待核','待补测','待处置','待双签','待客户回复','待放行','已采样','现行版本'];

export default function QualityJourney({onOpen,onBack}){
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
      <div><p>质量工作台 / 来料质量跟进</p><h1>来料质量与处置跟进</h1><span className="qj-header-state"><i className="qj-dot" data-tone="warning"/>当前批次 SH-2026-036 · 4 个环节 · 2 项待复核</span></div>
      <button type="button" onClick={()=>onBack?onBack():(window.location.hash='#workbench')}>返回我的工作</button>
    </header>

    <section className="oj-order" aria-label="来料批次概况">
      <div><span>来料检验单</span><strong>JY-2026-036</strong><small>收货批次 SH-2026-036</small></div>
      <div><span>来料</span><strong>6063 铝棒</strong><small>华源材料 · 1,000 千克</small></div>
      <div><span>测量进度</span><strong>已测 2 / 3 件</strong><small>YP-03 长度和外径缺测</small></div>
      <div><span>当前关注</span><strong>待质量负责人判定</strong><small>测量、判定、放行分岗办理</small></div>
    </section>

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
      <div className="qj-table-wrap"><table className="qj-table"><thead><tr><th>单据／对象号</th><th>对象</th><th>数量</th><th>状态</th><th>责任岗位</th><th>操作</th></tr></thead><tbody>{current.records.map(r=><tr key={r.no}>
        <td data-label="单据／对象号"><strong>{r.no}</strong></td><td data-label="对象">{r.object}</td><td data-label="数量">{r.qty}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td><td data-label="责任岗位">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>open(r.href)}>打开 →</button></td>
      </tr>)}</tbody></table></div>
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
