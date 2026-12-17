// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './outputHistory.css';
import {useWorkspaceSnapshot,useWorkspaceNavigationState} from '../customerDemand/WorkspaceSession';
import {useOutputReports, useReportLines} from './useOutputReports';

/**
 * 查看生产日报生成记录
 *
 * 真实来源：/api/tnet/page/outputHistory?groupBy=report
 *   报工明细 307,199 行按日报号归并 → 1,462 张日报；右栏明细按 reportNo 取该张日报的报工行。
 * 版式不变（选记录 → 看期间/状态/日报内容预览）。
 * 老库没有「生成状态」字段，也不存在「排队中 / 生成失败」的真实状态来源：
 *   页面只按真实计数写「含质量异常行 N 条 / 含待处理行 N 条 / 已生成」，不编状态。
 */
export default function OutputHistory() {
  const source=useWorkspaceSnapshot('output-history-source');
  const setNavigationState=useWorkspaceNavigationState();
  const {reports, total, loading, error} = useOutputReports(60);
  const [selected,setSelected] = useState('');
  const current = reports.find(item=>item.reportNo===selected) || reports[0] || null;
  const {rows:lines, loading:linesLoading, error:linesError} = useReportLines(current?.reportNo || '');
  const statusOf = (r) => r.failedLines>0 ? `含质量异常行 ${r.failedLines} 条` : r.pendingLines>0 ? `含待处理行 ${r.pendingLines} 条` : '已生成';
  return <main className="ohd-page">
    <header className="ohd-header"><div><p>报表与输出 / 生成记录</p><h1>查看生产日报生成记录</h1><span>选择一条记录，查看期间、状态和对照内容。</span></div><a href={source?'#report-output-review-demo':'#report-preview'} onClick={()=>setNavigationState('output-history-source',null)}>返回报表预览</a></header>
    <div className="ohd-notice">本页按生成状态查看对照记录；正式输出以受控发布为准。</div>
    <section className="ohd-summary"><div><span>报表名称</span><strong>生产日报</strong><small>报工明细按日报号归并</small></div><div><span>生成记录</span><strong>{loading?'…':`${total.toLocaleString('zh-CN')} 张`}</strong><small>现有数据 307,199 行报工明细</small></div><div><span>输出范围</span><strong>页面查看</strong><small>不产生正式文件</small></div></section>
    {(loading||error)&&<p className="ohd-hint" role="status">{loading?'正在按日报号归并现有报工明细…':`读取失败：${error}`}</p>}
    <div className="ohd-layout"><section className="ohd-card"><h2>选择生成记录</h2><p>按日报日期倒序，最近 {reports.length} 张。</p><div className="ohd-options" aria-label="报表生成记录">{reports.map(item=><button key={item.reportNo} type="button" aria-pressed={current?.reportNo===item.reportNo} onClick={()=>setSelected(item.reportNo)}><span>{item.reportDate || '日期缺失'}</span><small>{item.reportNo} · {item.lines} 行 · {item.pcs.toLocaleString('zh-CN')} 支</small></button>)}</div></section>
      <section className="ohd-card ohd-detail" aria-live="polite">
        {!current?<p>请选择左侧记录。</p>:<>
        <div className="ohd-detail-head"><div><p className="ohd-kicker">生产日报 / {current.reportNo}</p><h2>{current.reportDate || '日期缺失'}</h2></div><span className={'ohd-status ohd-status--'+(current.failedLines>0?'failed':current.pendingLines>0?'queued':'complete')}>{statusOf(current)}</span></div>
        <dl className="ohd-facts"><div><dt>统计期间</dt><dd>{current.reportDate || '—'}</dd></div><div><dt>日报号</dt><dd>{current.reportNo}</dd></div><div><dt>明细行数</dt><dd>{current.lines} 行</dd></div><div><dt>支数 / 吨数</dt><dd>{current.pcs.toLocaleString('zh-CN')} 支 / {current.tons} 吨</dd></div></dl>
        <div className="ohd-message"><strong>记录说明</strong><p>现有数据没有「生成状态」字段，此处的状态由该日报下报工行的质量标记计数得出，不是系统生成队列状态。</p></div>
        <h3>日报内容预览</h3>
        {linesLoading?<p className="ohd-hint">正在读取该张日报的报工明细…</p>:linesError?<p className="ohd-hint">读取失败：{linesError}</p>:
        lines.length?<div className="ohd-table-wrap"><table><thead><tr><th>生产单</th><th>工序</th><th>班组</th><th>数量</th></tr></thead><tbody>
          {lines.map((l,i)=><tr key={i}>
            <td data-label="生产单">来源缺失（报工明细无订单号）</td>
            <td data-label="工序">{l.lineCode || '—'}</td>
            <td data-label="班组">来源缺失（现有数据没有班组字段）</td>
            <td data-label="数量">{l.pcs.toLocaleString('zh-CN')} 支 / {l.kg} kg</td>
          </tr>)}
        </tbody></table></div>:<div className="ohd-empty"><strong>该张日报没有可展示的明细行</strong><p>按日报号未取到报工行。</p></div>}
        <p className="ohd-hint">记录和报表内容取自现有数据真实报工，不代表正式输出。进入工作区后请重新选择任务。</p><a className="ohd-workspace-link" href="#controlled-output">进入报表与输出工作区 →</a>
        </>}
      </section></div>
  </main>;
}
