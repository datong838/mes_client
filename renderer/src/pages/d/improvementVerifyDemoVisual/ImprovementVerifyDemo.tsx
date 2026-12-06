// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './improvementVerifyDemo.css';

const views = [
  {id:'action',label:'措施实施',title:'每周核对缺料与排程',status:'执行完成 · 案例',detail:'计划与采购每周共同核对缺料和排程，跟进交付准备。',facts:[['负责岗位','计划 / 采购'],['计划日期','2026-11-20'],['实施情况','已完成一次每周核对案例']],next:'保留实施记录，等待后续批次的效果验证。'},
  {id:'verification',label:'效果验证',title:'查看后续交付情况',status:'待验证 · 案例',detail:'以 2026 年 10 月交付达成率 82% 为参考，观察后续期间交付情况。',facts:[['验证岗位','经营管理 / 销售'],['验证依据','后续期间交付达成率及交期记录'],['当前结果','尚未完成验证']],next:'收集后续记录，再由相关岗位核对效果。'},
  {id:'closure',label:'关闭前待办',title:'查看关闭前待核事项',status:'待核对 · 未关闭',detail:'效果尚未完成独立验证，当前对照不能视为已关闭。',facts:[['措施记录','已完成一次每周核对案例'],['验证结果','待收集后续交付记录'],['关闭状态','未关闭']],next:'由相关岗位先核对验证依据与结果，再确定后续处理。'},
];

const verifyTodos=[
 {id:'gt018',no:'GT-2026-018',name:'交付准备跟进 · 措施实施',note:'已执行一次每周核对，缺料项未清零',amount:'措施 2 项',amountNote:'计划 11-20 完成',owner:'计划负责人 陈工',status:'执行完成',tone:'done'},
 {id:'gt021',no:'GT-2026-021',name:'交付准备跟进 · 效果验证',note:'待收集后续期间交付记录',amount:'待验证 1 项',amountNote:'达成率 82% 口径',owner:'经营负责人 林安',status:'待验证',tone:'warn'},
 {id:'gt024',no:'GT-2026-024',name:'交付准备跟进 · 关闭前待办',note:'验证未完成，事项不进入关闭',amount:'待核 3 项',amountNote:'未关闭',owner:'经营负责人 林安',status:'未关闭',tone:'danger'},
];

export default function ImprovementVerifyDemo() {
  const [selected,setSelected] = useState('action');
  const [period,setPeriod] = useState('');
  const [note,setNote] = useState('');
  const [preview,setPreview] = useState(false);
  const [active,setActive] = useState('gt018');
  const current = views.find(item=>item.id===selected);
  const row = verifyTodos.find(item=>item.id===active)||verifyTodos[0];
  return <main className="ivd-page">
    <header className="ivd-header"><div><p>经营管理 / 改进跟进</p><h1>查看交付改善与验证</h1><span>分别查看措施实施、独立验证和关闭前待办。</span></div><a href="#improvement-journey">返回经营改进跟进</a></header>
    <div className="ivd-notice">本次查看只读对照资料；不提交验证、不关闭改善事项，也不下发管理指标。</div>
    <section className="ms-summary"><div><span>改善事项</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>发现问题</span><strong>部分订单交付延期</strong><small>2026 年 10 月交付达成率 82%</small></div><div><span>数量 / 读数</span><strong>{row.amount}</strong><small>{row.amountNote}</small></div><div><span>责任岗 / 状态</span><strong>{row.owner}</strong><small>{row.status} · 待办 {verifyTodos.length} 条</small></div></section>
    <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>我的改进待办</h2><p>措施完成、效果验证与关闭判定各自独立，不互相替代。</p></div><span className="ms-count">{verifyTodos.length} 条</span></header><div className="ms-table"><div className="ms-tr ms-th"><span>事项编号</span><span>名称与说明</span><span>数量 / 读数</span><span>责任岗</span><span>状态</span></div>{verifyTodos.map(item=><button type="button" key={item.id} className={`ms-tr${active===item.id?' is-active':''}`} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ms-no">{item.no}</span><span className="ms-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ms-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ms-owner">{item.owner}</span><span className={`ms-state is-${item.tone}`}>{item.status}</span></button>)}</div></section>
    <div className="ivd-layout"><section className="ivd-card"><h2>选择查看内容</h2><p>措施、效果验证和关闭前待办分别查看。</p><div className="ivd-options" aria-label="改善跟进内容">{views.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="ivd-reminder"><strong>执行完成不等于效果已验证</strong><p>仍需查看后续结果和验证依据。</p></div></section>
      <section className="ivd-card ivd-detail" aria-live="polite"><div className="ivd-detail-head"><div><p className="ivd-kicker">改善事项 GT-2026-018 / {current.label}</p><h2>{current.title}</h2></div><span>{current.status}</span></div><p className="ivd-description">{current.detail}</p><dl className="ivd-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{selected==='verification'&&<details className="ivd-draft"><summary>填写效果跟进草稿</summary><label>观察期间<input type="month" value={period} onChange={event=>{setPeriod(event.target.value);setPreview(false);}}/></label><label>跟进说明<textarea rows="3" value={note} onChange={event=>{setNote(event.target.value);setPreview(false);}} placeholder="例如：核对本月交付记录"/></label><button type="button" disabled={!period&&!note.trim()} onClick={()=>setPreview(true)}>预览跟进内容</button>{preview&&<p role="status">观察期间：{period||'待填写'}；跟进说明：{note.trim()||'未填写'}。用于预览，效果仍待验证。</p>}</details>}<div className="ivd-next"><h3>下一步</h3><p>{current.next}</p><a href="#improvement-cases">查看改进事项工作区 →</a><small>进入工作区后请重新选择事项；页面不会自动带入。</small></div></section></div>
    <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ms-notices"><li className="ms-notice is-danger"><strong>措施完成 ≠ 独立验证</strong><p>GT-2026-018 措施已执行完成，但效果尚未由验证岗独立核对，事项不算闭环。</p></li><li className="ms-notice is-warn"><strong>未验证 ≠ 已关闭</strong><p>GT-2026-024 的关闭状态为未关闭；验证依据未齐时不得按已办结处理。</p></li><li className="ms-notice is-info"><strong>汇总不越权</strong><p>本区只显示本人获权范围内的改进事项；跨部门改进记录不在此汇总，也不随结果带出。</p></li><li className="ms-notice is-warn"><strong>填写 ≠ 提交验证</strong><p>本页填写的观察期间与跟进说明只用于预览；不提交验证、不关闭事项，也不改变执行记录。</p></li></ul></section>
  </main>;
}
