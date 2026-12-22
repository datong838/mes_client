// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderChangePreviewVisual/orderChangePreview.css';
import './reportPreview.css';
import {extraReportsC} from './extraReportsC';
import{PlatformTodo,PlatformExceptions}from'../documentJourney/platformSurface';
// 2026-12-10 Q71：原来三条待办带 BB-2026-041/042/043 假单号与「2 个批次 / 7,600 千克 / 60 支」假数量。
// 改为只描述三张报表的真实来源与粒度，数量由下表现算。
const PREVIEW_TODO=[{id:'stock',no:'报表预览',name:'库存组成（批次明细）',note:'物料 · 批次 · 质量状态',amount:'见下表',amountNote:'material_lot 批次见页内现算',owner:'仓储与报表岗',status:'预览，未生成正式报表',tone:'info'},{id:'production',no:'报表预览',name:'产量来源（生产日报）',note:'日报 · 日期 · 明细行 · 支数 · 吨数',amount:'见下表',amountNote:'报工归并（日报张数见页内现算）',owner:'生产与报表岗',status:'预览，未生成正式报表',tone:'info'},{id:'quality',no:'报表预览',name:'质量状态（完工明细）',note:'qaState 原值 · 行数',amount:'见下表',amountNote:'完工明细行数见页内现算',owner:'质量与报表岗',status:'预览，未生成正式报表',tone:'info'}];
const PREVIEW_EXCEPTIONS=[{title:'预览 ≠ 生成或发布报表',text:'本页只展示核对栏目与数据；实际报表须在工作区选择期间和资料后另行生成，预览不会生成、发布或发送报表。',tone:'info'},{title:'报表数据不等于业务事实',text:'对照数据用于说明栏目结构；库存、产量、质量与欠交数量不因出现在报表预览里就成为已确认的正式事实。',tone:'warn'},{title:'统计口径不跨范围相加',text:'各报表的期间、范围与单位各自固定；实物数量与金额不能互相换算，也不与其他期间的数据混用。',tone:'warn'},{title:'欠交数量不等于可发货数量',text:'订单欠交来自原订单与交付事实；可用库存、可用产能与欠交量分别核对，不以报表一栏推定可交付。',tone:'info'},{title:'汇总不越权',text:'报表可见范围按当前岗位与用途确定；预览不越权显示其他工厂、其他期间或工资、账户类栏目。',tone:'danger'}];
import {extraReportsA} from './extraReportsA';
import {extraReportsB} from './extraReportsB';
// 2026-12-10 Q71：原来 stock/production 两张内联表是假数据（（审查记录未取得） / FG-2026-031 / SC-2026-026 / 7,600 千克 / 60 支），
// 三个 extraReports 也全是合成行（已清空）。现在两张表都由真端点现算：
//   production ← page/outputHistory?groupBy=report（报工归并（日报张数见页内现算））
//   stock      ← page/inventory-lots（material_lot 批次见页内现算）
// 取不到就显示空态，不摆样例行。
const EMPTY_REPORT={name:'报表数据未取得',period:'—',columns:['说明'],rows:[['没有真数来源时不摆样例行']]};
const fmtN=(v)=>Number(v||0).toLocaleString('zh-CN');
function reportsFor(facts){
  const reports=facts?.reports||[];
  const lots=facts?.lots||[];
  return {
    production:{name:'产量来源（生产日报）',period:reports[0]?.reportDate||'库内暂无日报',
      columns:['日报单号','日期','明细行','支数','吨数'],
      rows:reports.length?reports.map(r=>[String(r.reportNo),String(r.reportDate),fmtN(r.lines),fmtN(r.pcs),Number(r.tons||0).toFixed(3)]):[]},
    stock:{name:'库存组成（批次明细）',period:lots[0]?`批次档案 ${fmtN(facts?.lotTotal)} 批`:'库内暂无批次',
      columns:['批次','物料','质量状态'],
      rows:lots.length?lots.map(l=>[String(l.lotNo),String(l.itemName||l.itemCode||'未关联'),String(l.qualityStatus)]):[]},
    quality:{name:'质量状态（完工明细）',period:'qaState 原值分布',
      columns:['状态','行数'],
      // qaState 只有 0/1/2 三个值且现有数据无字典（order-flow.page.ts 已有同样结论）→ 只给原值计数，不编状态名。
      rows:facts?.qa?[['qaState=0',fmtN(facts.qa.normal)],['qaState=1',fmtN(facts.qa.rework)],['qaState=2',fmtN(facts.qa.scrap)],['合计',fmtN(facts.qa.total)]]:[]},
  };
}
export default function ReportPreview(){
 // 2026-12-10 Q71：两张报表改真库现算；三个 extraReports 已清空，不再出现虚构 RPT 行。
 const [facts,setFacts]=React.useState(null);
 React.useEffect(()=>{let alive=true;Promise.all([
   fetch('/api/tnet/page/outputHistory?groupBy=report&pageSize=10',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():{reports:[]}),
   fetch('/api/tnet/page/inventory-lots?pageSize=10',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():{lots:[]}),
   fetch('/api/tnet/page/quality-scope-reality',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():{summary:{}}),
 ]).then(([h,l,q])=>{if(!alive)return;const sm=q?.summary||{};setFacts({
     reports:Array.isArray(h?.reports)?h.reports:[], lots:Array.isArray(l?.lots)?l.lots:[], lotTotal:Number(l?.total)||0,
     qa:{normal:Number(sm.qaNormal)||0,rework:Number(sm.qaRework)||0,scrap:Number(sm.qaScrap)||0,total:Number(sm.finishTotal)||0},
   });}).catch(()=>{});
  return()=>{alive=false;};},[]);
 const reports=reportsFor(facts);
 const [selected,setSelected]=useWorkspaceState('report-preview-selected','stock');const [query,setQuery]=React.useState('');const [rowQuery,setRowQuery]=React.useState('');const report=reports[selected]||reports.stock||EMPTY_REPORT;const visibleRows=report.rows.filter(row=>row.some(value=>String(value).toLowerCase().includes(rowQuery.trim().toLowerCase())));const matches=Object.entries(reports).filter(([,item])=>item.name.includes(query.trim()));return <main className="oc-preview"><header><div><p>文件与输出 / 报表查看</p><h1>查看报表对照</h1><span>栏目与数字取自现有数据现算（生产日报 / 批次档案 / 完工明细）；不是正式报表，也不据此判断经营结果。</span></div><a href="#document-journey">返回文件知识跟进</a></header><PlatformTodo dense title="当前待办与报表事项" note="本页查看与切换只改本页预览，不改设备状态、不改读数、不发布文件、不下发任何业务指标。" rows={PREVIEW_TODO} value={selected} onChange={value=>{setSelected(value);setRowQuery('');}}/><PlatformExceptions title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={PREVIEW_EXCEPTIONS}/><section className="oc-order"><div><span>报表名称</span><strong>{report.name}</strong><small>对照模板</small></div><div><span>统计日期</span><strong>{report.period}</strong><small>核对资料</small></div><div><span>当前状态</span><strong>预览</strong><small>未生成正式报表</small></div></section><div className="oc-columns"><section className="oc-card"><h2>选择报表</h2><p>选择要查看的对照内容。</p><label>查找报表<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="输入报表名称"/></label>{query.trim()&&<div className="report-search-results" aria-live="polite">{matches.length?<><strong>匹配 {matches.length} 项</strong>{matches.map(([key,item])=><button key={key} type="button" aria-pressed={selected===key} onClick={()=>{setSelected(key);setQuery('');setRowQuery('');}}>{item.name}</button>)}</>:<><p>没有找到匹配的报表。</p><button type="button" onClick={()=>setQuery('')}>清除查找</button></>}</div>}<label>报表类型<select value={selected} onChange={event=>{setSelected(event.target.value);setRowQuery('');}}>{Object.entries(reports).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}</select></label><div className="oc-next"><strong>查看说明</strong><p>这里展示核对栏目和数据。实际报表需在工作区选择期间和资料。</p></div><small>预览不会生成、发布或发送报表。</small></section><section className="oc-card"><h2>{report.name}</h2><p>{report.period} · 对照预览</p><label>查找报表内容<input type="search" value={rowQuery} onChange={event=>setRowQuery(event.target.value)} placeholder="输入物料、批次或其他内容"/>{rowQuery&&<button type="button" onClick={()=>setRowQuery('')}>清除查找</button>}</label><p role="status">显示 {visibleRows.length} / {report.rows.length} 条</p><table className="report-mobile-table"><thead><tr>{report.columns.map(column=><th key={column}>{column}</th>)}</tr></thead><tbody>{visibleRows.map((row,index)=><tr key={index}>{row.map((value,column)=><td key={column} data-label={report.columns[column]}>{value}</td>)}</tr>)}</tbody></table>{visibleRows.length===0&&<p>没有找到相关内容，请更换查找条件。</p>}<p><a href="#output-history-demo">查看报表生成记录 →</a></p><a href="#controlled-output">查看报表与输出工作区 →</a></section></div></main>}
