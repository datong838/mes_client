// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState, useMemo} from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './managementMetrics.css';
import {useManagementFacts, factStateLabel, factValue} from './useManagementFacts';

// 2026-12-14（P16 §35）：原来三条指标是写死的 82% / 76% / 94%，统计范围与截止时间
// （「一厂 · 2026 年 10 月订单」「10 月 31 日 18:00」）也是编的，还带两个人名（郑昊 / 何工）。
// 实测这三个**达成率**在库里没有分母可算：订单状态全 draft、无合同交期履约口径、
// 检验结果 inspection_results 0 行 —— 编一个百分比是最坏的做法。
// 现在改为读 GET page/management-overview-reality 的真实汇总（带口径原文）：
//   交付 → outstanding（客户订单未发量 0.073 吨）
//   生产 → production（完工重量 123,811.083 吨）
//   质量 → quality（待处置实物，处置分量 0 行）
// 数值是绝对量，单位不是 %，所以详情里的百分比进度条只在该项真有百分比口径时才出现。
const EMPTY_METRIC = {id:'', no:'—', name:'现有数据没有可计算的指标', value:'未取得', scope:'—', asOf:'—', trend:'—', source:'—', owner:'责任岗', status:'无记录', tone:'info', check:'—', percent:null};
export default function ManagementMetrics({onBack}){
 const real = useManagementFacts();
 const metrics = useMemo(() => {
   const f = real.facts || {};
   const pick = (key, id, name, check, code) => {
     const x = f[key];
     const st = factStateLabel(x?.state || 'unknown');
     return {
       id, no: code, name,
       value: factValue(x),
       scope: x?.note ? x.note.slice(0, 42) + (x.note.length > 42 ? '…' : '') : '未取得',
       asOf: '截至时间未标注（现有记录未提供）',
       trend: '无历史期可对比',
       source: x?.note || '未取得',
       owner: '责任岗（不写具体人）',
       status: st.text, tone: st.tone, check, percent: null,
     };
   };
   return [
     pick('outstanding', 'delivery', '交付 · 客户订单未发量', '未发量是绝对量；达成率需要「应交总量」作分母，库里订单状态全为 draft，无法判定已完成量，因此不给百分比。', '交付口径'),
     pick('production', 'production', '生产 · 完工重量', '完工重量来自 produceFinishDetails 原值求和；完成率需要计划总量同口径，工单计划量单位是支、完工是吨，不能直接相除。', '生产口径'),
     pick('quality', 'quality', '质量 · 待处置实物', '一次处置分量 0 行：既没有处置记录，也没有合格率的分母（检验结果为 0 行），不给合格率。', '质量口径'),
   ];
 }, [real.facts]);
 const [selected,setSelected]=useState('delivery');const current=metrics.find(item=>item.id===selected)||metrics[0]||EMPTY_METRIC;
 return <main className="management-metrics-demo"><header className="mm-head"><div><p>经营工作台 / 指标查看</p><h1>经营指标概览</h1><span>查看指标范围、变化和待核事项。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#improvement-journey')}>返回经营改进跟进</button></header>
 <p className="mm-note">{real.loading?"正在读取经营口径…":real.error?`经营口径读取失败（${real.error}）；本页不展示任何本地指标数值。`:"本次查看只读对照口径；不生成正式指标、不下发管理通知，也不包含个人明细。"}</p>
 <section className="ms-summary"><div><span>当前指标</span><strong>{current.no}</strong><small>{current.name}</small></div><div><span>对照数值</span><strong>{current.value}</strong><small>{current.trend}</small></div><div><span>责任岗</span><strong>{current.owner}</strong><small>截至 {current.asOf}</small></div><div><span>状态</span><strong>{current.status}</strong><small>待核指标 {metrics.length} 项</small></div></section>
 <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>我的指标待办</h2><p>各指标口径与截止时间分别核对，不合并为同一结论。</p></div><span className="ms-count">{metrics.length} 条</span></header><div className="ms-table"><div className="ms-tr ms-th"><span>指标编号</span><span>名称与范围</span><span>数值 / 趋势</span><span>责任岗</span><span>状态</span></div>{metrics.map(item=><button type="button" key={item.id} className={`ms-tr${selected===item.id?' is-active':''}`} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span className="ms-no">{item.no}</span><span className="ms-name"><strong>{item.name}</strong><small>{item.scope}</small></span><span className="ms-amount">{item.value}<small>{item.trend}</small></span><span className="ms-owner">{item.owner}</span><span className={`ms-state is-${item.tone}`}>{item.status}</span></button>)}</div></section>
 <div className="mm-grid"><section className="mm-panel"><h2>选择指标</h2><p>选择指标查看统计范围和说明。</p><div className="mm-options" role="group" aria-label="选择经营指标">{metrics.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.name}</strong><small>{item.scope}</small></span><em>{item.value}</em></button>)}</div></section>
 <section className="mm-panel" aria-live="polite"><div className="mm-title"><div><p className="mm-kicker">经营指标 · 业务对照</p><h2>{current.name}</h2></div><strong>{current.value}</strong></div><div className="mm-rate">{current.percent!=null?<><progress max="100" value={current.percent} aria-label={`${current.name}对照数值`}/><small>当前对照数值，统计范围与来源见下方。</small></>:<p role="status" style={{margin:0}}>该项没有百分比口径：上表是真实绝对量，不换算成达成率（缺分母会变成编数字）。</p>}</div><dl className="mm-facts"><div><dt>统计范围</dt><dd>{current.scope}</dd></div><div><dt>截至时间</dt><dd>{current.asOf}</dd></div><div><dt>趋势</dt><dd>{current.trend}</dd></div></dl><details className="mm-source" key={selected}><summary>查看统计范围与来源</summary><dl><div><dt>统计范围</dt><dd>{current.scope}</dd></div><div><dt>截至时间</dt><dd>{current.asOf}</dd></div><div><dt>来源资料</dt><dd>{current.source}</dd></div></dl><p>来源仍待核对，本对照不生成正式指标。</p></details><div className="mm-check"><strong>待核说明</strong><p>{current.check}</p></div><a href={current.id==='delivery'?'#sales-orders':current.id==='production'?'#reporting':'#inspection'}>查看{current.id==='delivery'?'订单':current.id==='production'?'生产报工':'质量检验'}工作区 →</a><small>相关页面为独立对照，进入后请重新选择单据；不同指标的范围与截止时间分别查看。</small><a href="#improvement-journey">查看经营改进跟进 <span aria-hidden="true">→</span></a></section></div>
 <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ms-notices"><li className="ms-notice is-danger"><strong>汇总不越权</strong><p>本页只汇总获权口径内的订单；个人明细与跨岗位数据不在此列，也不随汇总带出。</p></li><li className="ms-notice is-warn"><strong>来源待核 ≠ 已核定</strong><p>当前数值来源于对照待核资料；来源未经核对前不作为考核或结算依据。</p></li><li className="ms-notice is-info"><strong>口径分别成立</strong><p>交付、生产与质量三项指标的范围与截止时间不同，不合并为同一个达成结论。</p></li><li className="ms-notice is-warn"><strong>查看 ≠ 下发指标</strong><p>在本页切换指标只改变查看对象；不生成正式指标、不下发到责任岗，也不改变事项状态。</p></li></ul></section></main>;
}
