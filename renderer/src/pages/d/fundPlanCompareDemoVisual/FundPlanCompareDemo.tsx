// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './fundPlanCompareDemo.css';

const plans = [
  {id:'original',label:'原计划',income:'¥ 300,000',payment:'¥ 240,000',difference:'¥ 60,000',status:'原计划 · 案例',detail:'原计划预计收款 300,000 元、付款 240,000 元。'},
  {id:'draft',label:'调整草稿',income:'¥ 280,000',payment:'¥ 250,000',difference:'¥ 30,000',status:'待确认 · 未提交',detail:'拟调整预计收款和付款安排，具体金额及日期仍待核对。'},
];

const fundTodos=[
 {id:'fp018',no:'FP-2026-018',name:'12 月资金计划原版',note:'差额 ¥ 60,000，实际匹配未确认',amount:'差额 ¥ 60,000',amountNote:'收款 ¥ 300,000',owner:'资金计划 周敏',status:'原计划',tone:'done'},
 {id:'fp021',no:'FP-2026-021',name:'12 月调整草稿',note:'收款与付款金额待确认，未提交',amount:'差额 ¥ 30,000',amountNote:'收款 ¥ 280,000',owner:'资金计划 周敏',status:'待确认',tone:'warn'},
 {id:'fp024',no:'FP-2026-024',name:'实际收付记录匹配',note:'本对照未核对到账与付款凭据',amount:'待核 1 项',amountNote:'未确认',owner:'财务 郑昊',status:'待核对',tone:'info'},
];

const moneyChange=(original,draft)=>{const amount=value=>Number(value.replace(/[^0-9.-]/g,''));const delta=amount(draft)-amount(original);return `${delta>0?'+':delta<0?'−':''}¥ ${Math.abs(delta).toLocaleString('zh-CN')}`;};
export default function FundPlanCompareDemo() {
  const [selected,setSelected] = useState('original');
  const [active,setActive] = useState('fp018');
  const current = plans.find(item=>item.id===selected);
  const row = fundTodos.find(item=>item.id===active)||fundTodos[0];
  return <main className="fpc-page">
    <header className="fpc-header"><div><p>经营管理 / 资金计划</p><h1>查看资金计划调整</h1><span>分别查看原计划和拟调整草稿。</span></div><a href="#improvement-journey">返回经营改进跟进</a></header>
    <div className="fpc-notice">本次查看只读计划口径；不提交计划、不发起付款，也不改变实际收付记录。</div>
    <section className="ms-summary"><div><span>当前对象</span><strong>{row.no}</strong><small>{row.name}</small></div><div><span>金额</span><strong>{row.amount}</strong><small>{row.amountNote}</small></div><div><span>责任岗</span><strong>{row.owner}</strong><small>计划期间 2026 年 12 月</small></div><div><span>状态</span><strong>{row.status}</strong><small>待办 {fundTodos.length} 条</small></div></section>
    <section className="ms-card ms-queue"><header className="ms-card-head"><div><h2>我的资金计划待办</h2><p>计划金额与实际收付分开核对。</p></div><span className="ms-count">{fundTodos.length} 条</span></header><div className="ms-table"><div className="ms-tr ms-th"><span>计划编号</span><span>名称与说明</span><span>金额</span><span>责任岗</span><span>状态</span></div>{fundTodos.map(item=><button type="button" key={item.id} className={`ms-tr${active===item.id?' is-active':''}`} aria-pressed={active===item.id} onClick={()=>setActive(item.id)}><span className="ms-no">{item.no}</span><span className="ms-name"><strong>{item.name}</strong><small>{item.note}</small></span><span className="ms-amount">{item.amount}<small>{item.amountNote}</small></span><span className="ms-owner">{item.owner}</span><span className={`ms-state is-${item.tone}`}>{item.status}</span></button>)}</div></section>
    <section className="fpc-compare" aria-label="原计划与草稿对照"><h2>原计划与草稿对照</h2><p>选择版本查看核对事项。</p><div className="fpc-compare-scroll"><table><thead><tr><th>项目</th><th>原计划</th><th>调整草稿</th><th>变化</th></tr></thead><tbody><tr><th>预计收款</th><td>{plans[0].income}</td><td>{plans[1].income}</td><td>{moneyChange(plans[0].income,plans[1].income)}</td></tr><tr><th>预计付款</th><td>{plans[0].payment}</td><td>{plans[1].payment}</td><td>{moneyChange(plans[0].payment,plans[1].payment)}</td></tr><tr><th>计划差额</th><td>{plans[0].difference}</td><td>{plans[1].difference}</td><td>{moneyChange(plans[0].difference,plans[1].difference)}</td></tr></tbody></table></div><div className="fpc-compare-actions">{plans.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}>查看{item.label}</button>)}</div></section>
    <div className="fpc-layout"><section className="fpc-card"><h2>选择计划版本</h2><p>查看各版本的预计金额。</p><div className="fpc-options" aria-label="资金计划版本">{plans.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span>{item.label}</span><small>{item.status}</small></button>)}</div><div className="fpc-reminder"><strong>计划不等于实际收付</strong><p>实际记录需分别核对，当前对照匹配状态未确认。</p></div></section>
      <section className="fpc-card fpc-detail" aria-live="polite"><div className="fpc-detail-head"><div><p className="fpc-kicker">2026 年 12 月 / {current.label}</p><h2>{current.label}</h2></div><span>{current.status}</span></div><p className="fpc-description">{current.detail}</p><dl className="fpc-facts"><div><dt>计划收款</dt><dd>{current.income}</dd></div><div><dt>计划付款</dt><dd>{current.payment}</dd></div><div><dt>计划差额</dt><dd>{current.difference}</dd></div></dl><div className="fpc-match"><strong>实际匹配状态：未确认</strong><p>尚未在本对照中核对实际收付款记录，不能据计划金额推定到账或付款。</p></div><a className="fpc-link" href="#fund-plan-preview">查看资金计划对照 →</a><small className="fpc-hint">进入其他页面后请重新选择资料，不会自动带入。</small></section></div>
    <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header><ul className="ms-notices"><li className="ms-notice is-danger"><strong>计划 ≠ 实际收付</strong><p>FP-2026-018 的 ¥ 300,000 是预计收款；本对照未核对到账凭据，不视为已收款。</p><button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'plan-not-actual'}}));}}>？助手提示</button></li><li className="ms-notice is-warn"><strong>草稿 ≠ 已提交</strong><p>FP-2026-021 调整草稿尚未提交，也不改变原计划版本，两者分开留存。</p></li><li className="ms-notice is-info"><strong>汇总不越权</strong><p>本页只显示企业层面获权资金计划；个人账户与他人往来不在此列，也不随对照表带出。</p></li><li className="ms-notice is-warn"><strong>差额单独判定</strong><p>计划差额由预计收款减预计付款得出；实际差额需按收付记录单独核算。</p></li></ul></section>
  </main>;
}
