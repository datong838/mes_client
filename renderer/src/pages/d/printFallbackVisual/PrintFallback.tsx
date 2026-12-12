// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10 Q68：原来"日报内容"是编的（生产单 SC-2026-026 / 工序挤压 / 完成数量 60 支 / 2026-11-24）。
// 改为读真日报：page/outputHistory?groupBy=report（老库报工按 sourceDjbh 归并，共 1,462 张日报），
// 取最新一张的单号、日期、明细行数、支数、吨数与异常行数；取不到就显示没有日报，不摆样例。
import React, {useEffect, useState} from 'react';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import './printFallback.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function PrintFallback() {
  const [available,setAvailable] = useState(false),[fallback,setFallback]=useState(false),[checked,setChecked]=useState(false);
  const [report,setReport]=useState(null),[total,setTotal]=useState(0),[loadErr,setLoadErr]=useState('');
  useEffect(()=>{let alive=true;fetch('/api/tnet/page/outputHistory?groupBy=report&pageSize=1',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(!alive)return;setReport(Array.isArray(d?.reports)&&d.reports.length?d.reports[0]:null);setTotal(Number(d?.totalReports)||0);})
    .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
   return()=>{alive=false;};},[]);
  const paper = report ? <div className="pfd-paper"><div className="pfd-paper-head"><strong>生产日报</strong><small>{report.reportDate} · 报工归并</small></div><dl><div><dt>日报单号</dt><dd>{report.reportNo}</dd></div><div><dt>明细行数</dt><dd>{fmtN(report.lines)} 行</dd></div><div><dt>完成支数</dt><dd>{fmtN(report.pcs)} 支</dd></div><div><dt>完成吨数</dt><dd>{Number(report.tons||0).toFixed(3)} 吨</dd></div><div><dt>异常行</dt><dd>返工/报废 {fmtN(report.failedLines)} 行 · 待处理 {fmtN(report.pendingLines)} 行</dd></div></dl></div>
    : <div className="pfd-paper"><div className="pfd-paper-head"><strong>生产日报</strong><small>{loadErr?`读取失败：${loadErr}`:'库内暂无日报'}</small></div><dl><div><dt>日报单号</dt><dd>{loadErr?'—':'未生成'}</dd></div></dl><small>{loadErr?'不显示替代内容。':'报工明细尚未归并成日报，先到报工工作区落记录。'}</small></div>;
  return <main className="pfd-page">
    <header className="pfd-header"><div><p>终端与现场 / 输出能力</p><h1>生产日报</h1><span>查看日报内容与当前打印状态。</span></div><a href="#endpoint-overview">返回终端总览</a></header>
    <div className="pfd-notice">{available?'当前可查看生产日报预览；正式输出前请核对终端。':'当前终端打印不可用，可先在页面查看日报。'}</div>
    <section className="pfd-summary"><div><span>单据</span><strong>生产日报</strong><small>{report?`最新 ${report.reportNo} · ${report.reportDate}`:'库内暂无日报'} · 共 {fmtN(total)} 张</small></div><div><span>终端能力</span><strong>{available?'可用':'不可用'}</strong><small>请核对当前终端</small></div><div><span>正式输出</span><strong>另行操作</strong><small>请在正式工作区核对</small></div></section>
    <div className="pfd-layout"><DesignTool title="打印状态检查"><section className="pfd-card"><h2>选择能力状态</h2><p>查看不同状态下的页面提示。</p><div className="pfd-options" aria-label="打印能力状态"><button type="button" aria-pressed={available} onClick={()=>{setAvailable(true);setFallback(false);setChecked(false);}}><span>打印能力可用</span><small>查看对照预览</small></button><button type="button" aria-pressed={!available} onClick={()=>{setAvailable(false);setFallback(false);setChecked(false);}}><span>打印能力不可用</span><small>查看替代处理提示</small></button></div></section></DesignTool>
      <section className="pfd-card pfd-detail" aria-live="polite"><div className="pfd-detail-head"><div><p className="pfd-kicker">生产日报 / 输出能力</p><h2>{available?'查看报表对照':'打印能力不可用'}</h2></div><span>{available?'可用':'不可用'}</span></div>{available ? <><p className="pfd-description">以下为页面预览，未生成正式报表。库内报工已归并 {fmtN(total)} 张日报。</p>{paper}<div className="pfd-note"><strong>仅查看预览</strong><p>本页没有真实打印或下载操作。</p></div></> : <><div className="pfd-unavailable"><strong>当前终端无法使用浏览器打印</strong><p>请联系管理员核对浏览器和终端的输出能力。</p><details><summary>查看需要核对的信息</summary><p>报表：生产日报 · {report?`单号 ${report.reportNo} · 日期 ${report.reportDate}`:'库内暂无日报'}</p><p>请核对终端连接、浏览器打印能力及可用输出方式。</p></details></div><div className="pfd-actions"><button type="button" onClick={()=>setFallback(value=>!value)}>{fallback?'收起日报内容':'在页面查看日报'}</button><button type="button" onClick={()=>setChecked(true)}>重新查看输出状态</button></div>{checked&&<p className="pfd-feedback" role="status">当前仍显示打印不可用；请核对终端输出能力。此操作未调用打印。</p>}{fallback&&<>{paper}<small>页面查看，不代表已打印。</small></>}<div className="pfd-note"><strong>需要正式文件时</strong><p>请进入正式报表工作区核对资料和可用的下载方式；本页不会下载文件。</p></div></>}<a className="pfd-link" href="#controlled-output">查看报表与输出工作区 →</a><small className="pfd-hint">进入工作区后请重新选择报表，页面不会自动带入。</small></section></div>
  </main>;
}
