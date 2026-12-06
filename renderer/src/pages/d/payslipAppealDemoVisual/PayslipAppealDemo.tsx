// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './payslipAppealDemo.css';
import '../peopleTaskRoute/peopleShell.css';

const items = [{label:'基本工资',amount:'¥ 5,000.00'}, {label:'岗位津贴',amount:'¥ 1,000.00'}, {label:'加班工资',amount:'¥ 600.00'}, {label:'代扣项目',amount:'− ¥ 600.00'}];

const exceptions=[
 {tone:'stop',title:'本人、代办与审批分离',text:'本人填写的是自己的疑问草稿；代办只能在授权对象与时限内提交，不能代替本人确认；审批由人事或薪资岗位单独办理。'},
 {tone:'warn',title:'工资条不代表已支付',text:'工资条显示的是应发与代扣构成；是否已支付、有无更正差额，需在工资结算与支付核实环节另行核对。'},
 {tone:'',title:'他人金额一律遮蔽',text:'本页只显示本人工资条，不提供他人查询入口；他人的应发、扣项与实发金额在系统内也不展示。'},
 {tone:'ok',title:'填写不等于提交申诉',text:'本页填写与预览只生成草稿，不会发送给人事，也不会生成正式申请或触发复核流程。'},
];

export default function PayslipAppealDemo() {const [sel,setSel]=React.useState(0);
  const [reason,setReason] = useState('');
  const [topic,setTopic] = useState('');
  const [preview,setPreview] = useState('');
  return <main className="pad-page">
    <header className="pad-header"><div><p>本人资料 / 工资条</p><h1>查看本人工资条</h1><span>查看工资构成，或填写需要核对的问题。</span></div><a href="#people-journey">返回人员与薪资跟进</a></header>
    <div className="pad-notice">本页只显示本人的工资条，不提供他人资料；填写和预览不会发送申诉，也不会修改工资记录。</div>
    <section className="pad-summary"><div><span>工资期间</span><strong>2026 年 11 月</strong><small>工资单 PR-2026-0132</small></div><div><span>本人工资合计</span><strong>¥ 6,000.00</strong><small>应发扣除代扣后</small></div><div><span>支付状态</span><strong>支付待核</strong><small>工资条不代表已经支付</small></div><div><span>责任岗</span><strong>薪资专员 · 周航</strong><small>本人 李明 EMP-2026-024</small></div></section>
    <div className="pq-todo"><button type="button" className="pq-todo-item" aria-pressed={sel===0} onClick={()=>setSel(0)}><span className="pq-todo-line"><strong>YW-2026-0166</strong><em>待本人核对</em></span><span>加班工资疑问 · 李明 EMP-2026-024</span><span className="pq-todo-meta"><span>金额/数量 <b>加班工资 ¥ 600.00</b></span><span>期间 <b>2026 年 11 月</b></span><span>责任岗 <b>本人 · 李明</b></span></span></button><button type="button" className="pq-todo-item" aria-pressed={sel===1} onClick={()=>setSel(1)}><span className="pq-todo-line"><strong>YW-2026-0167</strong><em>待本人核对</em></span><span>代扣项目疑问 · 李明 EMP-2026-024</span><span className="pq-todo-meta"><span>金额/数量 <b>代扣 ¥ 600.00</b></span><span>期间 <b>2026 年 11 月</b></span><span>责任岗 <b>本人 · 李明</b></span></span></button></div>
    <div className="pad-layout"><section className="pad-card"><div className="pad-heading"><div><p className="pad-kicker">本人工资 / 2026 年 11 月</p><h2>工资组成</h2></div><span>支付待核</span></div><dl className="pad-items">{items.map(item=><div key={item.label}><dt>{item.label}</dt><dd>{item.amount}</dd></div>)}</dl><div className="pad-total"><span>应发合计</span><strong>¥ 6,000.00</strong></div><p className="pad-hint">金额与项目来自本人工资单 PR-2026-0132；实际支付与更正差额请在工资结算环节按单据核对。</p></section>
      <section className="pad-card"><p className="pad-kicker">本人核对 / 草稿</p><h2>填写工资问题</h2><p>写下需要核对的项目或原因。</p><label className="pad-field">需要核对的工资项目<select value={topic} onChange={event=>{setTopic(event.target.value);setPreview('');}}><option value="">请选择项目</option>{items.map(item=><option key={item.label} value={item.label}>{item.label}</option>)}<option value="其他">其他问题</option></select></label><label className="pad-field">问题说明<textarea rows="5" maxLength="500" value={reason} onChange={event=>{setReason(event.target.value);setPreview('');}} placeholder="例如：请核对本月加班工资" /></label><div className="pad-count">{reason.length} / 500</div><button className="pad-primary" type="button" disabled={!reason.trim()} onClick={()=>setPreview({reason:reason.trim(),topic:topic||'未选择'})}>预览申诉草稿</button><div className="pad-preview" aria-live="polite">{preview ? <><strong>申诉草稿 · 本地未发送</strong><p>核对项目：{preview.topic}</p><p>{preview.reason}</p><small>本预览不会发送给人事或生成正式申请。</small></> : <><strong>填写后查看预览</strong><p>草稿仅在本次页面中查看，不会发送。</p></>}</div><div className="pq-exception">{exceptions.map(item=><article key={item.title} className={item.tone}><strong>{item.title}</strong><p>{item.text}</p></article>)}</div><div className="pq-outcome"><strong>YW-2026-0166 · 本人疑问草稿</strong><p>关联期间 2026 年 11 月 · 关联工资单 PR-2026-0132 · 提交人 本人 李明 EMP-2026-024</p><p>本次填写不上账、不修改工资、不提交申诉，也不发起任何支付。</p></div><a className="pad-link" href="#payroll-settlement">查看薪资工作区 →</a><small className="pad-hint">进入工作区后请重新选择资料；页面不会自动带入。</small></section></div>
  </main>;
}
