// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './reportColumnsDraft.css';
import {useReportColumns} from './useReportColumns';

/**
 * 生产日报列预览
 *
 * 真实来源：/api/tnet/page/reportColumnsDraft —— 老库日报列字典 21 列（column/label/desc/sample）。
 * 版式不变：左边选列、右边表格预览；只是列清单与样例行换成真实值。
 * 老库只读（服务端 note 明确「没有列配置的写通道」），勾选只影响本页预览，不保存、不生成报表。
 */
export default function ReportColumnsDraft({onBack}){
 const {columns, sampleRow, loading, error} = useReportColumns();
 const [chosen,setChosen]=useWorkspaceState('report-columns-draft-chosen',()=>null);
 const allIds=columns.map(item=>item.id);
 // 首次进来（chosen 还是 null）默认全选；之后沿用用户自己的选择
 const chosenIds=Array.isArray(chosen)?chosen:allIds;
 const toggle=id=>setChosen(chosenIds.includes(id)?chosenIds.filter(x=>x!==id):[...chosenIds,id]);
 const visible=columns.filter(item=>chosenIds.includes(item.id));
 return <main className="report-columns-draft-demo"><header className="rc-head"><div><p>文件与知识 / 报表配置</p><h1>生产日报列预览</h1><span>选择需要查看的栏目，预览对照记录。</span></div><button type="button" onClick={()=>onBack?onBack():window.location.hash='#document-journey'}>返回文件知识跟进</button></header>
 <p className="rc-note">{loading?'正在读取现有数据日报列字典…':error?`读取失败：${error}`:`现有数据日报列字典共 ${columns.length} 列，列清单与样例值均为真实数据`}；选择只改变预览，不下载报表；正式办理在工作区完成。</p>
 <div className="rc-grid"><section className="rc-panel"><h2>选择显示栏目</h2><p>至少选择一列才能查看表格。</p>
 <div className="rc-options">{columns.map(item=><label key={item.id}><input type="checkbox" checked={chosenIds.includes(item.id)} onChange={()=>toggle(item.id)} /><span>{item.label}</span></label>)}</div>
 <p className="rc-selection" role="status">已选择 {visible.length} / {columns.length} 列</p>
 <button className="rc-restore" type="button" onClick={()=>setChosen(allIds)}>恢复全部栏目</button>
 {!visible.length&&<p className="rc-warning" role="alert">请至少选择一列。</p>}</section>
 <section className="rc-panel" aria-live="polite"><div className="rc-title"><h2>日报预览</h2><span>1 条样例（每列取现有数据首行真实值）</span></div>
 {visible.length?<div className="rc-table" role="region" aria-label="生产日报预览" tabIndex="0"><table><thead><tr>{visible.map(item=><th key={item.id} title={item.desc||''}>{item.label}</th>)}</tr></thead><tbody><tr>{visible.map(item=><td key={item.id}>{sampleRow[item.id] ?? '—'}</td>)}</tr></tbody></table></div>:<p className="rc-empty">请选择至少一列以查看预览。</p>}
 <p className="rc-hint">列清单与样例值来自现有数据字典，未生成正式日报。</p><a href="#report-preview">查看报表预览 →</a><small>进入后请重新选择报表。</small></section></div></main>;
}
