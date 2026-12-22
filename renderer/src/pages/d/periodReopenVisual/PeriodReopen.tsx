// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './periodReopen.css';
import {usePeriodReopen} from './usePeriodReopen';

/**
 * 期间重开与历史记录
 *
 * 真实来源：/api/tnet/page/periodReopen —— 会计期间主数据 kjqj 84 个期间。
 * 版式不变（左三环节 / 右详情 + 重开草稿）。
 *
 * **为什么没有「可重开的封存期间」**：老库结账标志 jz 在 84 个期间上全部为 0，从没结过账，
 * 所以「反结账 / 重开」在老库里没有对象；重开申请单、后续核算单老库也没有表。
 * 页面因此把「原封存」如实写成「尚无已结账期间」，而不是编一个封存单号。
 */
export default function PeriodReopen(){
 const {summary, loading, error} = usePeriodReopen();
 const [selected,setSelected]=useWorkspaceState('period-reopen-view','archive'),
       [draft,setDraft]=useWorkspaceState('period-reopen-draft',{reason:'',scope:''}),
       [preview,setPreview]=useWorkspaceState('period-reopen-preview',false);
 const src = loading ? '正在读取现有数据会计期间…' : error ? `读取失败：${error}` : '';
 const views=[
  {id:'archive',label:'原期间记录',status: loading?'读取中':(summary.closedCount?`已结账 ${summary.closedCount} 个`:'尚无已结账期间'),code:'kjqj',title:'查看原期间封存',
   detail:'查看原期间的原关闭记录；历史封存继续保留，重开不删除原记录。',
   facts:[
    ['会计期间总数', loading?'…':`${summary.total} 个`],
    ['已结账（封存）期间', loading?'…':`${summary.closedCount} 个`],
    ['最近期间', summary.latest?`${summary.latest.periodLabel}（${summary.latest.startDate} ~ ${summary.latest.endDate}）`:'—'],
    ['最早期间', summary.earliest?summary.earliest.periodLabel:'—'],
    ['有盘点明细的期间', loading?'…':`${summary.withCountLines} 个`],
    ['结账标志', '现有数据 jz 期间标志全部为 0，从未结账'],
   ],next:'现有数据没有结账记录，也就没有可重开的封存期间。'},
  {id:'request',label:'重开申请',status:'现有数据没有重开申请记录',code:'—',title:'查看重开申请',
   detail:'仅针对成本差异提出申请，重开范围和原因需单独核对；原封存记录继续保留。',
   facts:[
    ['申请编号','来源缺失（现有数据没有重开申请记录）'],
    ['申请原因','—'],
    ['拟处理范围','—'],
    ['所属期间', summary.latest?summary.latest.periodLabel:'—'],
    ['审批状态','—'],
   ],next:'要能申请，得先有结账与重开申请记录。'},
  {id:'follow',label:'后续核算',status:'现有数据没有后续核算记录',code:'—',title:'查看后续核算',
   detail:'批准和重开后才可按实际流程核算差异；原封存记录仍可查看，实际收付款不自动改变。',
   facts:[
    ['后继编号','来源缺失（现有数据没有后续核算记录）'],
    ['成本差异','待核算'],
    ['原封存记录','不存在（从未结账）'],
    ['实际收付款','不自动改变'],
    ['所属期间', summary.latest?summary.latest.periodLabel:'—'],
   ],next:'待结账与重开流程真实发生后再接。'},
 ];
 const item=views.find(view=>view.id===selected)||views[0];
 return <main className="pro-page"><header className="pro-header"><div><p>财务期间 / 重开与后续</p><h1>期间重开与历史记录</h1><span>分别查看原封存、重开申请和后续核算。</span></div><a href="#cost-comparison">返回成本方案对比</a></header>
 <div className="pro-notice">本页只做原封存、重开申请与后续核算的查看与草稿：不会重开期间、不会发布成本，也不会改变实际收付款；原封存记录不因重开申请而删除。{src?`（${src}）`:''}</div>
 <div className="pro-layout"><section className="pro-card"><h2>选择查看内容</h2><p>按环节查看资料与待办。</p><div className="pro-list">{views.map(view=><button type="button" key={view.id} aria-pressed={selected===view.id} onClick={()=>setSelected(view.id)}><span><strong>{view.code}</strong><small>{view.label}</small></span><span>{view.status}</span></button>)}</div></section>
 <section className="pro-card pro-detail" aria-live="polite"><div className="pro-title"><div><p>期间管理 / {item.label}</p><h2>{item.title}</h2></div><span>{item.status}</span></div><p>{item.detail}</p><h3>查看资料</h3><dl>{item.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
 {selected==='request'&&<section className="pro-draft"><h3>填写重开草稿</h3><p>原期间仍无结账记录，填写不会发起申请。</p><label>重开原因<textarea rows="3" value={draft.reason} onChange={event=>{setDraft(previous=>({...previous,reason:event.target.value}));setPreview(false);}} placeholder="填写拟核对的差异" /></label><label>拟处理范围<input value={draft.scope} onChange={event=>{setDraft(previous=>({...previous,scope:event.target.value}));setPreview(false);}} placeholder="填写期间与范围" /></label><button type="button" onClick={()=>setPreview(true)}>预览草稿</button>{preview&&<div className="pro-draft-preview" role="status"><strong>重开草稿 · 未提交</strong><p>原期间：{summary.latest?summary.latest.periodLabel:'—'} · 型材工厂成本</p><p>现有数据 84 个期间结账标志全部为 0，没有已封存记录可重开，本草稿仅为填写预览</p><p>原因：{draft.reason.trim()||'未填写'}</p><p>范围：{draft.scope.trim()||'未填写'}</p><small>本页只查看与暂存草稿，正式办理在工作区完成；不执行重开，也不发布成本或改变实际收付款。</small></div>}</section>}
 <div className="pro-next"><strong>下一步</strong><p>{item.next}</p><a href="#period-review-demo">查看期间检查 →</a></div><small>本页资料与其它工作区各自独立，不自动带入。</small></section></div></main>;
}
