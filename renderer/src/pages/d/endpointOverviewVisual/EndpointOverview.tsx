// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import './endpointOverview.css';

export function TodoTable({title='终端待办',kicker='工作界面 / 待办',rows=[],doc=[],hint='',children}){
  const [sel,setSel]=React.useState(rows[0]?.no),[q,setQ]=React.useState(''),[st,setSt]=React.useState('全部状态');
  const [preview,setPreview]=React.useState(null);
  const states=['全部状态',...new Set(rows.map(r=>r.state))];
  const shown=rows.filter(r=>(st==='全部状态'||r.state===st)&&(!q.trim()||`${r.no}${r.item}${r.owner}`.includes(q.trim())));
  const cur=shown.find(r=>r.no===sel)||shown[0];
  return <main className="qj-page endpoint-todo-page">
    <header className="qj-page-head"><div><p>{kicker}</p><h1>{title}</h1><span className="qj-badge" data-tone="warning">共 {rows.length} 条待办</span></div><a className="qj-btn" href="#workbench">返回我的工作</a></header>
    {children}
    {doc.length>0&&<dl className="qj-fieldgrid qj-docmeta">{doc.map(([l,v],i)=><div key={i}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
    <div className="qj-filter">
      <label>单号／事项<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入单号或事项"/></label>
      <label>状态<select value={st} onChange={e=>setSt(e.target.value)}>{states.map(s=><option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>待办事项表</h2><span>共 {shown.length} 条 · 点选行查看办理详情</span></div>
    <div className="qj-table-wrap"><table className="qj-table"><thead><tr><th>单号</th><th>事项</th><th>状态</th><th>责任岗</th><th>操作</th></tr></thead>
      <tbody>{shown.map(r=><tr key={r.no} data-selected={cur?.no===r.no}>
        <td data-label="单号"><strong>{r.no}</strong></td><td data-label="事项">{r.item}</td>
        <td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td><td data-label="责任岗">{r.owner}</td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>{setSel(r.no);setPreview(null);}}>查看 →</button></td>
      </tr>)}</tbody></table></div>
    {shown.length===0&&<p className="qj-empty">当前条件下没有待办。<button type="button" onClick={()=>{setQ('');setSt('全部状态');}}>清除条件</button>后查看全部 {rows.length} 条。</p>}
    {hint&&<p className="qj-hint">{hint}</p>}
    {cur&&<section className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{cur.no}</span><h2>{cur.item}</h2></div><span className="qj-badge" data-tone={cur.tone}>{cur.state}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>单号</dt><dd>{cur.no}</dd></div><div><dt>事项</dt><dd>{cur.item}</dd></div>
        <div><dt>状态</dt><dd>{cur.state}</dd></div><div><dt>责任岗</dt><dd>{cur.owner}</dd></div>
        <div><dt>当前环节</dt><dd>{cur.stage}</dd></div><div><dt>办理说明</dt><dd>{cur.detail}</dd></div>
      </dl>
      <footer className="qj-actions">
        <button type="button" aria-expanded={preview===cur.no} onClick={()=>setPreview(preview===cur.no?null:cur.no)}>{preview===cur.no?'收起交接预览':'预览交接信息'}</button>
      </footer>
      {preview===cur.no&&<section className="qj-hint" aria-label="交接预览"><strong>{cur.no} · {cur.item}</strong><p>{cur.owner} · {cur.state}</p><p>{cur.detail}</p></section>}
    </section>}
  </main>;
}
function EndpointTable(){
  const [sel,setSel]=React.useState('mobile'),[q,setQ]=React.useState(''),[vr,setVr]=React.useState('全部');
  const data=[
    {id:'desktop',type:'桌面工作区',href:'#quotation',entry:'报价与审价',roles:'销售跟单、报价编制、生产计划',cap:'全量表格编辑与打印',tone:'success',variant:'独立桌面布局',isV:false},
    {id:'web',type:'Web 协同',href:'#collaboration',entry:'跨岗协同',roles:'计划员、采购员、质量工程师',cap:'查看交接，不代提交',tone:'info',variant:'和桌面端一致',isV:false},
    {id:'mobile',type:'移动作业',href:'#mobile-tasks',entry:'交接任务',roles:'质检员、仓管员、班组',cap:'离线只暂存本机',tone:'warning',variant:'同一页面窄屏变体',isV:true},
    {id:'touch',type:'触摸终端',href:'#shop-floor',entry:'现场任务',roles:'班组、车间主任',cap:'只做本班工序与报工',tone:'warning',variant:'同一页面触控变体',isV:true},
    {id:'device',type:'设备同步',href:'#device-sync',entry:'设备与数据同步',roles:'设备管理员、IT 运维',cap:'只读状态与队列',tone:'info',variant:'独立终端管理页',isV:false},
    {id:'management',type:'经营管理',href:'#management-overview',entry:'经营指标与风险',roles:'经营负责人',cap:'查看指标和风险，按范围下钻',tone:'info',variant:'经营管理工作区',isV:false},
  ];
  const rows=data.filter(r=>(vr==='全部'||(vr==='窄屏变体'?r.isV:!r.isV))&&(!q.trim()||`${r.type}${r.entry}${r.roles}`.includes(q.trim())));
  const cur=rows.find(r=>r.id===sel)||rows[0];
  return <main className="qj-page endpoint-list-page">
    <header className="qj-page-head"><div><p>工作界面 / 六端入口</p><h1>六端工作体验 · 终端清单</h1><span className="qj-badge" data-tone="warning">桌面、Web、移动、现场触摸、经营、设备同步</span></div><a className="qj-btn" href="#workbench">返回我的工作</a></header>
    <nav className="endpoint-review-scenarios" aria-label="终端交互情形">
      <a className="qj-btn" href="#cross-device-handoff-demo">桌面发起与移动接力</a>
      <a className="qj-btn" href="#shared-terminal-demo">共享工位换人</a>
      <a className="qj-btn" href="#device-sync">离线暂存与回执</a>
    </nav>
    <div className="qj-filter">
      <label>端／入口／岗位<input value={q} onChange={e=>setQ(e.target.value)} placeholder="输入端、入口或岗位"/></label>
      <label>页面形态<select value={vr} onChange={e=>setVr(e.target.value)}>{['全部','窄屏变体','独立页面'].map(s=><option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={()=>{setQ('');setVr('全部');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>终端清单</h2><span>共 {rows.length} 条 · 点选行查看详情</span></div>
    <div className="qj-table-wrap"><table className="qj-table"><thead><tr><th>端</th><th>代表入口</th><th>适用岗位</th><th>能力边界</th><th>是否窄屏变体</th><th>操作</th></tr></thead>
      <tbody>{rows.map(r=><tr key={r.id} data-selected={cur?.id===r.id}>
        <td data-label="端"><strong>{r.type}</strong></td><td data-label="代表入口">{r.entry}</td>
        <td data-label="适用岗位">{r.roles}</td><td data-label="能力边界"><span className="qj-badge" data-tone={r.tone}>{r.cap}</span></td>
        <td data-label="是否窄屏变体"><span className="qj-badge" data-tone={r.isV?'warning':'info'}>{r.variant}</span></td>
        <td data-label="操作"><button type="button" className="qj-link" onClick={()=>setSel(r.id)}>查看 →</button></td>
      </tr>)}</tbody></table></div>
    {rows.length===0&&<p className="qj-empty">当前条件下没有终端。<button type="button" onClick={()=>{setQ('');setVr('全部');}}>清除条件</button>后查看全部 {data.length} 条。</p>}
    <p className="qj-hint">按工作场景打开对应页面。共享工位换人可从上方交互对照进入。</p>
    {cur&&<section className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">{cur.type}</span><h2>{cur.entry}</h2></div><span className="qj-badge" data-tone={cur.isV?'warning':'info'}>{cur.variant}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>端</dt><dd>{cur.type}</dd></div><div><dt>代表入口</dt><dd>{cur.entry}</dd></div>
        <div><dt>适用岗位</dt><dd>{cur.roles}</dd></div><div><dt>能力边界</dt><dd>{cur.cap}</dd></div>
        <div><dt>页面形态</dt><dd>{cur.variant}</dd></div><div><dt>是否窄屏变体</dt><dd>{cur.isV?'是 · 同一页面变体':'否 · 独立页面'}</dd></div>
      </dl>
      <footer className="qj-actions"><a className="qj-btn" href={cur.href}>打开{cur.entry} →</a></footer>
    </section>}
  </main>;
}
export default function EndpointOverview(){return <EndpointTable/>;}
