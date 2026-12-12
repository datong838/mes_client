// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './reportCapability.css';

// 2026-12-10 Q68：原来三条记录是编造的（三个假 RPT 单号 + 假时间 + 「· 案例」状态）。
// 改为读真生产日报（page/outputHistory?groupBy=report，实测 1,462 张），取最近三张；
// 老库没有「生成/下载状态」字段，所以状态一栏只写「已归并」，下载能力如实写未提供。
const buildRecords=(rows)=>rows.slice(0,3).map((r,i)=>({
 id:'r'+i,label:'日报',number:r.reportNo,period:r.reportDate,
 time:r.reportDate,status:'已归并（'+r.lines+' 行）',capability:'本页不提供下载',
 detail:'该日报由报工明细按单号归并而来：'+r.pcs+' 支 / '+Number(r.tons||0).toFixed(3)+' 吨；正式文件与下载能力需另行核对。',
}));

export default function ReportCapability() {
  const [rows,setRows]=useState([]),[loadErr,setLoadErr]=useState('');
  React.useEffect(()=>{let alive=true;fetch('/api/tnet/page/outputHistory?groupBy=report&pageSize=3',{headers:{Accept:'application/json'}})
    .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
    .then(d=>{if(alive)setRows(Array.isArray(d?.reports)?d.reports:[]);})
    .catch(e=>{if(alive)setLoadErr(String(e?.message||e));});
   return()=>{alive=false;};},[]);
  const records=buildRecords(rows);
  const [selected,setSelected] = useState('');
  const current = records.find(item=>item.id===selected)||records[0];
  return <main className="rcd-page">
    <header className="rcd-header"><div><p>报表与输出 / 生成记录</p><h1>查看报表与下载状态</h1><span>选择记录，查看生成情况和输出能力提示。</span></div><a href="#report-preview">返回报表预览</a></header>
    <div className="rcd-notice">本页为独立的参考业务对照；切换不会真实生成或下载报表。</div>
    <section className="rcd-summary"><div><span>报表名称</span><strong>生产日报</strong><small>对照模板</small></div><div><span>日报记录</span><strong>{records.length} 张</strong><small>{loadErr?`读取失败：${loadErr}`:`共 ${rows.length} 张（取最近三张）`}</small></div><div><span>下载能力</span><strong>需另行核对</strong><small>本页不提供下载</small></div></section>
    <div className="rcd-layout"><section className="rcd-card"><h2>选择生成记录</h2><p>查看三种对照状态。</p><div className="rcd-options" aria-label="报表生成记录">{!records.length&&<p role="status">没有可查看的日报记录{loadErr?`（读取失败：${loadErr}）`:""}；不摆样例单号。</p>}{records.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.number} · {item.period}</small></button>)}</div></section>
      <section className="rcd-card rcd-detail" aria-live="polite"><div className="rcd-detail-head"><div><p className="rcd-kicker">生产日报 / {current?.number||'—'}</p><h2>{current?.period||'—'}</h2></div><span>{current?.status||'—'}</span></div><dl className="rcd-facts"><div><dt>生成时间</dt><dd>{current?.time||'—'}</dd></div><div><dt>生成状态</dt><dd>{current?.status||'—'}</dd></div><div><dt>下载能力</dt><dd>{current?.capability||'—'}</dd></div></dl><div className="rcd-description"><strong>记录说明</strong><p>{current?.detail||'—'}</p></div>{records.length>0 ? <div className="rcd-preview"><strong>生产日报内容</strong><p>{current?`${current.number} · ${current.period} · ${current.status}`:'—'}</p><small>用于页面查看，不是正式输出文件。</small></div> : <div className="rcd-empty"><strong>暂无可查看内容</strong><p>请先核对生成结果与资料状态。</p></div>}<a className="rcd-link" href="#controlled-output">查看报表与输出工作区 →</a><small className="rcd-hint">进入工作区后请重新选择记录，页面不会自动带入。</small></section></div>
  </main>;
}
