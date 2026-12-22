// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './cashForecastReview.css';
import '../financeTaskRouteVisual/reviewShell.css';
import {useFinanceReality,describeFinance,fmtN} from '../shared/useFinanceReality';

// 2026-12-10（Q68）：原来这三张卡写死 JZ-2026-12 第 2 版、预计收款 ¥300,000 / 付款 ¥240,000、
// 实际收款 ¥120,000 / 付款 ¥86,400、责任岗「出纳 林明 / 资金主管 陈启」。
// 库里 fund_plan / cash_account_movement / payment 全 0 行 —— 资金计划一次都没编过。
// 现在卡片只描述「这一步要核什么」，金额与编号一律不写，真口径由 useFinanceReality 上屏。
const views=[
 {id:'draft',label:'计划草稿',status:'无记录',tone:'wait',title:'核对预计收付的依据',code:'本页无计划编号',amount:'计划金额未产生',period:'—',owner:'资金计划编制岗',
  detail:'按客户回款计划与供应商付款排期汇总；草稿未审批前不作为付款依据。',
  facts:[['计划记录','暂无编制记录'],['计划期间','本页不指定期间'],['责任岗','资金计划编制岗'],['预计收款','未编制'],['预计付款','未编制'],['计划差额','未编制'],['本期事项','缺少资金计划表数据']],
  points:['回款计划来自客户合同账期，需要按客户逐笔核。','付款排期来自供应商到期日，不能拿采购单日期代替。','资金差额要等收付两侧都编完才算得出。'],
  exception:'计划差额为正不代表可以加急付款；单笔付款仍以到期日与审批为准。'},
 {id:'review',label:'计划审阅',status:'无审阅记录',tone:'wait',title:'核对审阅关注事项',code:'本页无审阅编号',amount:'待核事项未产生',period:'—',owner:'资金主管岗',
  detail:'审阅关注回款日期依据、付款到期分布与年末资金缺口。',
  facts:[['审阅记录','暂无记录'],['审阅岗位','资金主管岗'],['审阅截止','未设定'],['待核事项','未产生'],['审阅结论','未出具'],['本期事项','缺少审阅记录']],
  points:['核对回款是否有对账单或到账承诺。','核对付款到期日与合同约定是否一致。','确认资金缺口是否需要提前安排。'],
  exception:'审阅意见与计划版本分开记录；意见未落定前计划仍为草稿。'},
 {id:'actual',label:'计划与实际',status:'无实际记录',tone:'stop',title:'对照计划与实际收付',code:'本页无对照编号',amount:'实际金额未产生',period:'—',owner:'资金主管岗',
  detail:'实际到账与付款以银行回单和各单据为准，没有回单前保持待核。',
  facts:[['资金流水','暂无记录'],['付款记录','暂无'],['计划收款','未编制'],['实际收款','无'],['计划付款','未编制'],['实际付款','无'],['本期事项','缺少回单与流水']],
  points:['没有资金流水就无法判断到账时间。','没有付款记录就无法判断付款进度。','差额分析必须等收付两侧都有真实单据。'],
  exception:'计划与实际不合并计算；未到账金额不冲抵已付款金额。'},
];

export default function CashForecastReview() {
  const real = useFinanceReality();
  const [selected,setSelected] = useState('draft');
  const [opinion,setOpinion] = useState('');
  const [preview,setPreview] = useState(false);
  const current = views.find(item=>item.id===selected);
  const valid = opinion.trim().length>1;
  return <main className="rv cfr-page">
    <header className="rv-top"><div><p className="rv-kicker">资金管理 / 资金预测</p><h1>资金预测与审阅</h1><p>计划草稿、审阅关注与实际对照分别查看；本页只查看与暂存草稿，正式办理在工作区完成；不发起付款。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

    <div className="rv-stats">
      <div className="rv-stat"><span>资金计划</span><strong>{real.loading?'…':fmtN(real.fundPlans)} 个</strong><small>计划行 {real.loading?'…':fmtN(real.fundPlanLines)} 条</small></div>
      <div className="rv-stat"><span>资金流水</span><strong>{real.loading?'…':fmtN(real.cashMovements)} 条</strong><small>付款 {real.loading?'…':fmtN(real.payments)} 笔</small></div>
      <div className="rv-stat"><span>可识别客户</span><strong>{real.loading?'…':fmtN(real.customers)} 个</strong><small>来自销售订单的客户身份</small></div>
      <div className="rv-stat"><span>责任岗</span><strong>资金计划编制 / 资金主管</strong><small>岗位固定，不写具体人</small></div>
    </div>
    <p className="rv-note">{describeFinance(real,'fund')}</p>

    <div className="rv-cols">
      <section className="rv-card">
        <h2>查看内容</h2>
        <p>计划、审阅与实际分别核对，不相互替代。</p>
        <div className="rv-tabs" style={{marginTop:11}}>{views.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setPreview(false);}}>{item.label}</button>)}</div>
        <div className="rv-queue" style={{marginTop:11}}>{views.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setPreview(false);}}>
          <span className="rv-todo-line"><strong>{item.code}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
          <span className="rv-todo-meta"><span>{item.label} · {item.title}</span></span>
          <span className="rv-todo-meta"><b>{item.amount}</b></span>
          <span className="rv-todo-meta"><span>{item.period}</span><span>责任岗 {item.owner}</span></span>
        </button>)}</div>
        <div className="rv-exception">
          <article className="warn"><strong>草稿 ≠ 发布</strong>计划未审批发布前仅用于内部推演，不得作为对外承诺或付款排期依据。</article>
          <article className="stop"><strong>计划 ≠ 实际</strong>没有银行回单确认的到账与付款不计入实际，也不冲抵已确认的收付金额。</article>
        </div>
      </section>

      <section className="rv-card" aria-live="polite">
        <h2>{current.label} · {current.title}</h2>
        <p>{current.detail}</p>
        <dl className="rv-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <ul className="rv-list">{current.points.map(point=><li key={point}>{point}</li>)}</ul>
        <div className="rv-note">{current.exception}</div>
        <div className="rv-form">
          <label className="rv-field">审阅意见（仅本页草稿）
            <textarea rows="3" value={opinion} placeholder="填写对金额、日期依据或资金缺口的意见" onChange={event=>{setOpinion(event.target.value);setPreview(false);}}/>
          </label>
          <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview(true)}>预览审阅意见</button></div>
        </div>
        {preview&&valid?<div className="rv-outcome"><strong>审阅意见 · 未提交</strong>
          <p>本次意见不绑定任何计划版本（暂无资金计划）</p>
          <p>对应环节：{current.label}</p>
          <p>意见：{opinion.trim()}</p>
          <p>计划状态保持草稿，审阅结论未写入计划。</p>
          <p>本页只查看与暂存草稿，正式办理在工作区完成；不发布版本、不生成付款单，意见仅留在本页草稿。</p>
        </div>:<p className="rv-note" style={{marginTop:10}}>填写后可预览意见草稿。</p>}
        <p className="rv-note" style={{marginTop:10}}>本页只查看与暂存草稿，正式办理在工作区完成；不发布版本、不触发付款，计划金额不代表实际收付。</p>
        <div className="rv-links"><a href="#fund-plan-preview">资金计划对照 →</a><a href="#payments">收付款工作区 →</a></div>
      </section>
    </div>
  </main>;
}
