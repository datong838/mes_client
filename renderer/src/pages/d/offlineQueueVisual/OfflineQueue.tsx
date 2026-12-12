// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './offlineQueue.css';

// 2026-12-10 Q68：原来四条队列记录是编造的（四个假业务单号 + 假时间 + 假状态后缀）。
// 离线队列没有服务端表可读（本地暂存机制），所以本页只保留四种状态的处理口径，不再列具体单号。
const records = [
  {id:'waiting',label:'待发送',title:'离线草稿',number:'未编号',time:'—',state:'暂存',detail:'草稿保存在本终端，尚未发送；不伪造已上传。',result:'尚无正式结果',next:'网络恢复后，由现场人员核对并按实际流程处理。'},
  {id:'received',label:'已收到',title:'离线记录',number:'未编号',time:'—',state:'已收到',detail:'记录已收到，后续处理情况仍需核对。',result:'处理结果待核',next:'在对应工作区查看处理结果，收到记录不代表办理完成。'},
  {id:'unknown',label:'结果待确认',title:'离线记录',number:'未编号',time:'—',state:'结果待确认',detail:'记录曾尝试发送，但当前未确认处理结果。',result:'正式结果待核对',next:'先查看工作区中的处理结果，再决定后续操作。'},
  {id:'confirmed',label:'已确认',title:'离线记录',number:'未编号',time:'—',state:'已确认',detail:'记录已收到确认信息，可查看记录内容。',result:'结果已确认',next:'进入相应工作区核对记录，后续事项分别办理。'},
];

export default function OfflineQueue() {
  const [selected,setSelected] = useState('waiting');
  const [query,setQuery] = useState('');
  const visible = records.filter(item => `${item.number} ${item.title} ${item.label}`.toLowerCase().includes(query.trim().toLowerCase()));
  const current = visible.find(item=>item.id===selected) || visible[0];
  return <main className="oqd-page">
    <header className="oqd-header"><div><p>现场终端 / 数据队列</p><h1>查看弱网记录队列</h1><span>选择一条记录，查看当前状态和结果确认情况。</span></div><a href="#endpoint-overview">返回终端总览</a></header>
    <div className="oqd-notice">本页为参考的业务核对；查看不会真实发送、重试或更改记录。</div>
    <section className="oqd-summary" aria-label="按状态筛选记录">{records.map(item=><div key={item.id}><span>{item.label}</span><strong>1 条</strong><small>{item.state.replace(' · 案例', '')} · 案例</small><button type="button" className="oqd-reset" aria-pressed={query === item.label} onClick={()=>setQuery(query === item.label ? '' : item.label)}>{query === item.label ? '显示全部记录' : `查看${item.label}记录`}</button></div>)}</section>
    <div className="oqd-layout"><section className="oqd-card"><h2>选择记录</h2><p>按状态查看记录，也可按编号或名称查找。</p><label className="oqd-search">查找记录<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="输入记录编号或名称" /></label><p role="status">找到 {visible.length} 条记录 {query && <button type="button" className="oqd-reset" onClick={()=>setQuery('')}>清除查找</button>}</p><div className="oqd-options" aria-label="队列记录">{visible.map(item=><button key={item.id} type="button" aria-pressed={current?.id===item.id} onClick={()=>setSelected(item.id)}><span>{item.label} · {item.title}</span><small>{item.number}　/　{item.time}</small></button>)}</div></section>
      {current ? <section className="oqd-card oqd-detail" aria-live="polite"><div className="oqd-detail-head"><div><p className="oqd-kicker">记录 {current.number}</p><h2>{current.title}</h2></div><span className={'oqd-status oqd-status--'+current.id}>{current.state}</span></div><div className="oqd-record"><span>记录时间</span><strong>{current.time}</strong><p>{current.detail}</p></div><div className="oqd-result"><span>结果确认</span><strong>{current.result}</strong><p>发送队列状态与正式工作区中的结果需要分别核对。</p></div><div className="oqd-next"><h3>下一步</h3><p>{current.next}</p><a href={current.id==='waiting'?'#reporting':current.id==='received'?'#equipment':current.id==='unknown'?'#warehouse':'#actual-observation'}>查看{current.id==='waiting'?'报工':current.id==='received'?'设备':current.id==='unknown'?'收货':'现场观察'}工作区 →</a><a href="#device-sync">查看终端与同步工作区 →</a><small>相关页面为独立对照，进入后请重新选择单据、终端或记录；页面不会自动带入。</small></div></section> : <section className="oqd-card oqd-detail" aria-live="polite"><h2>未找到记录</h2><p>请检查编号或名称，或清除查找后查看全部记录。</p><button type="button" className="oqd-reset" onClick={()=>setQuery('')}>查看全部记录</button></section>}</div>
  </main>;
}
