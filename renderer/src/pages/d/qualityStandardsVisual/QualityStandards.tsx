// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68）：原页是一张编好的来料检验单 JY-2026-036 / 收货批次 SH-2026-036 / 6063 铝棒 / 华源材料，
// 外加两套编好的标准（客户要求 R2 与 企业标准 R4，带 CUST-6063-R2 / QY-6063-R4 图号、39.8～40.2 毫米，
// 以及质量负责人陈工 / 检验员李岚 / 客户跟单王琳）。
// 库里实际：inspection 1 行占位、inspection_result 0；老库检验台账源表本身 0 行（Q50 已核）。
// 真的只有 7 个检验项类型（page/inspectionStandards）。所以本页改为「真类型 + 标准空态」。
import React, {useEffect, useState} from 'react';
import './qualityStandards.css';

const API = '/api/tnet/page/inspectionStandards';

export default function QualityStandards({onBack}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[selected,setSelected]=useState('');
 useEffect(()=>{
  let alive=true;
  fetch(API,{headers:{Accept:'application/json'}})
   .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
   .then(d=>{if(!alive)return;setData(d);setSelected((d.itemTypes||[])[0]?.itemTypeId||'');})
   .catch(e=>{if(alive)setError(String(e.message||e));});
  return()=>{alive=false;};
 },[]);
 const types=(data&&data.itemTypes)||[];
 const current=types.find(t=>t.itemTypeId===selected);
 const total=data?(data.totalStandards??(data.standards||[]).length):0;
 return <main className="quality-standards-demo"><header className="qs-head"><div><p>质量工作台 / 来料标准</p><h1>来料检验标准查看</h1><span>按检验项类型查看标准版本与检查项目。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#quality-journey')}>返回来料质量跟进</button></header>
 <section className="qs-summary">
  <div><span>检验项类型</span><strong>{data?types.length:'…'} 类</strong><small>现有数据真实的检验项分类</small></div>
  <div><span>标准条数</span><strong>{data?total:'…'} 条</strong><small>检验项与检验记录表都没有数据</small></div>
  <div><span>当前查看</span><strong>{current?current.itemTypeName:'—'}</strong><small>{current?'该类型的标准版本尚未编制':'选择左侧类型'}</small></div>
 </section>
 <p className="qs-note">{error?`检验项类型读取失败：${error}`:'现有数据口径：检验项类型 7 类是真实分类；标准清单 无记录、检验记录 无记录，所以这里没有客户要求版本、没有企业标准版本，也没有检验单号、批次号与实测值。'}</p>
 <div className="qs-grid">
  <section className="qs-panel"><h2>检验项类型</h2><p>这 7 类是现有数据真实存在的分类，点开看该类型下有什么。</p>
   <div className="qs-options" role="group" aria-label="选择检验项类型">{types.map(t=><button type="button" key={t.itemTypeId} aria-pressed={selected===t.itemTypeId} onClick={()=>setSelected(t.itemTypeId)}><span><strong>{t.itemTypeName}</strong><small>类型编号 {t.itemTypeId}</small></span><em>无标准</em></button>)}</div>
   {!data&&!error&&<p className="ui-hint">正在读取检验项类型…</p>}
  </section>
  <section className="qs-panel" aria-live="polite">
   <div className="qs-title"><div><p className="qs-kicker">{current?`${current.itemTypeName} · 类型 ${current.itemTypeId}`:'未选择类型'}</p><h2>{current?current.itemTypeName:'—'}</h2></div><span className="qs-status">无标准</span></div>
   <dl className="qs-facts">
    <div><dt>标准版本</dt><dd>未编制（standards 无记录）</dd></div>
    <div><dt>适用检验单</dt><dd>无：inspection 仅有迁移占位、inspection_result 无记录</dd></div>
    <div><dt>责任岗位</dt><dd>质量负责人 / 检验员</dd></div>
   </dl>
   <div className="qs-items"><strong>{current?current.itemTypeName:'该类型'} · 检查项目</strong>
    <ul><li>本系统还没有这一类型的标准版本，所以没有「外观怎么判、尺寸允差多少、抽几件」这类可执行条款。</li></ul>
   </div>
   <div className="qs-check"><strong>待核事项</strong><p>要出这一页，先要有：检验项标准表（类型 + 版本 + 判定条款）、检验单表（哪批来料按哪版标准）、逐项实测值。三样现在都没有记录。</p></div>
   <div className="qs-related"><strong>查看样品与测量记录</strong><p>没有检验单就没有样品与实测值。</p><a href="#inspection-samples-demo">查看样品与测量 →</a><a href="#inspection-retest-demo">查看初测与复测 →</a><small>各页面按单号分别打开对应记录，不会自动带入本批标准。</small></div>
   <a href="#quality-journey">查看来料质量跟进 <span aria-hidden="true">→</span></a>
  </section>
 </div></main>;
}
