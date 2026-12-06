// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../documentJourneyVisual/documentSurface.css';
import './delegationReviewDemo.css';

const delegations=[
 {id:'WT-2026-018',from:'林主管',to:'周经理',scope:'采购申请审阅',start:'2026 年 11 月 20 日 09:00',end:'2026 年 11 月 27 日 18:00',status:'生效中',note:'仅查看对照中指定的采购申请审阅事项。'},
 {id:'WT-2026-021',from:'陈主管',to:'吴经理',scope:'费用单审阅',start:'2026 年 12 月 1 日 09:00',end:'2026 年 12 月 5 日 18:00',status:'尚未生效',note:'对照委托尚未进入指定生效时间。'},
 {id:'WT-2026-009',from:'刘主管',to:'吴经理',scope:'全部单据审阅',start:'2026 年 11 月 01 日 09:00',end:'2026 年 11 月 30 日 18:00',status:'已到期',note:'对照委托已过结束时间，权限不再有效。'},
];
const delegationTodos=[
 {id:'wt018',no:'WT-2026-018',name:'采购申请审阅 · 林主管 → 周经理',note:'仅指定事项与时间范围',amount:'代办 1 项',amountNote:'11-20 至 11-27',owner:'周经理',status:'生效中',tone:'info'},
 {id:'wt021',no:'WT-2026-021',name:'费用单审阅 · 陈主管 → 吴经理',note:'尚未进入生效时间',amount:'待生效 1 项',amountNote:'12-01 起',owner:'吴经理',status:'尚未生效',tone:'warn'},
 {id:'wt009',no:'WT-2026-009',name:'全部单据审阅 · 刘主管 → 吴经理',note:'范围过宽，且已过结束时间',amount:'已到期 1 项',amountNote:'需复核范围',owner:'数据管理员 吴敏',status:'范围过宽',tone:'danger'},
];

export default function DelegationReviewDemo({onBack}){
 const [selected,setSelected]=useState(delegations[0].id);const [active,setActive]=useState('wt018');const current=delegations.find(item=>item.id===selected);const row=delegationTodos.find(item=>item.id===active)||delegationTodos[0];
 return <main className="delegation-review-demo"><header className="dg-head"><div><p>系统管理 / 审批委托</p><h1>审批委托查看</h1><span>查看委托双方、事项范围和生效时间。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#admin-task-route')}>返回系统管理路线</button></header>
 <section className="dg-summary dg-summary-wide"><div><span>委托记录</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>当前状态</span><strong>{row.status}</strong><small>{row.amount} · {row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>当前办理岗位</small></div><div><span>待处理</span><strong>1 项</strong><small>WT-2026-018 生效中</small></div></section>
 <div className="dg-todo"><div className="dg-todo-head"><h2>我的委托待办</h2><span>{delegationTodos.length} 项</span></div><div className="dg-todo-list">{delegationTodos.map(item=><button type="button" key={item.id} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ds-no">{item.no}</span><span className="ds-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ds-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ds-owner">{item.owner}</span><span className={`ds-state${item.tone?` is-${item.tone}`:''}`}>{item.status}</span></button>)}</div></div>
 <p className="dg-note">本次查看不提交授权、不更改权限；委托是否生效由原范围与生效时间分别判定。</p><div className="dg-grid"><section className="dg-panel"><h2>委托记录</h2><p>选择记录查看指定事项和时间。</p><div className="dg-options" role="group" aria-label="选择审批委托">{delegations.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.scope}</strong><small>{item.from} → {item.to}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="dg-panel" aria-live="polite"><div className="dg-title"><div><p className="dg-kicker">委托记录 {current.id}</p><h2>{current.scope}</h2></div><span className="dg-status">{current.status}</span></div><p>{current.note}</p><dl className="dg-facts"><div><dt>委托人</dt><dd>{current.from}</dd></div><div><dt>代办人</dt><dd>{current.to}</dd></div><div><dt>事项范围</dt><dd>{current.scope}</dd></div><div><dt>生效时间</dt><dd>{current.start}</dd></div><div><dt>结束时间</dt><dd>{current.end}</dd></div><div><dt>当前状态</dt><dd>{current.status}</dd></div></dl><div className="dg-limit"><strong>委托范围</strong><p>仅限所列指定事项和时间，不代表代办人获得委托人的全部权限。</p></div><small>进入管理工作区后请重新选择委托记录。</small><a href="#admin-task-route">查看系统管理路线 <span aria-hidden="true">→</span></a></section></div>
 <section className="ds-card dg-exceptions"><header className="ds-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ds-notices"><li className="ds-notice is-danger"><strong>管理员不默认看工资</strong><p>账号与角色范围页默认不展示工资明细；WT-2026-009 的“全部单据审阅”范围过宽，不能据此读取工资类单据。</p></li><li className="ds-notice is-warn"><strong>委托 ≠ 全部权限</strong><p>WT-2026-018 只覆盖采购申请审阅事项与指定时间窗；代办人不能代看委托范围外的单据。</p></li><li className="ds-notice is-info"><strong>未生效不产生代办权</strong><p>WT-2026-021 尚未进入 12-01 生效时间，当前不产生任何代办权限。</p></li><li className="ds-notice is-warn"><strong>到期不延续</strong><p>WT-2026-009 已过 11-30 结束时间，权限不再有效，需重新授权。</p></li></ul></section></main>;
}
