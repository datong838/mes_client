// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './cashForecastReviewDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const views=[
 {id:'draft',label:'计划草稿',status:'第 2 版 · 未审批',tone:'wait',title:'核对预计收付',code:'JZ-2026-12',amount:'预计收款 ¥ 300,000.00 · 预计付款 ¥ 240,000.00',period:'2026 年 12 月',owner:'出纳 林明',
  detail:'按客户回款计划与供应商付款排期汇总，草稿未审批前不作为付款依据。',
  facts:[['计划编号','JZ-2026-12 · 第 2 版'],['计划期间','2026 年 12 月'],['责任岗','出纳 林明 · 编制'],['预计收款','¥ 300,000.00 · 客户 2 家'],['预计付款','¥ 240,000.00 · 供应商 3 家'],['计划差额','¥ 60,000.00'],['本期事项','草稿待审批发布']],
  points:['客户 A 回款 180,000.00 元计划于 12-10 到账，需核对合同账期。','客户 B 回款 120,000.00 元计划于 12-25 到账，跨年末需确认实际日期。','供应商付款含原料 150,000.00 元、加工费 60,000.00 元、运费 30,000.00 元。'],
  exception:'计划差额为正不代表可以加急付款；单笔付款仍以到期日与审批为准。'},
 {id:'review',label:'计划审阅',status:'待审阅',tone:'wait',title:'核对审阅关注事项',code:'JZ-2026-12 · 待审',amount:'待核事项 3 项 · 审阅截止 2026-11-28',period:'2026 年 12 月',owner:'资金主管 陈启',
  detail:'审阅关注回款日期依据、付款到期分布与年末资金缺口。',
  facts:[['计划编号','JZ-2026-12 · 待审阅'],['审阅岗位','资金主管 · 陈启'],['审阅截止','2026-11-28'],['待核事项','3 项'],['审阅结论','未出具'],['本期事项','审阅意见待提交']],
  points:['核对客户 A 回款是否有对账单或到账承诺。','核对供应商付款到期日与合同约定是否一致。','确认年末资金缺口是否需要提前安排。'],
  exception:'审阅意见与计划版本分开记录；意见未落定前计划仍为草稿。'},
 {id:'actual',label:'计划与实际',status:'实际待核',tone:'stop',title:'对照计划与实际收付',code:'JZ-2026-12 · 实际对照',amount:'实际收款 ¥ 120,000.00 · 实际付款 ¥ 86,400.00',period:'2026 年 12 月',owner:'资金主管 陈启',
  detail:'实际到账与付款以银行回单和各单据为准，未取得回单前保持待核。',
  facts:[['对照计划','JZ-2026-12 · 2026 年 12 月'],['计划收款','¥ 300,000.00'],['实际收款','¥ 120,000.00 · 1 笔已核'],['计划付款','¥ 240,000.00'],['实际付款','¥ 86,400.00 · 1 笔已复核'],['责任岗','资金主管 · 陈启'],['本期事项','回单待核实']],
  points:['客户 B 回款 120,000.00 元尚无回单，不按计划金额确认。','供应商原料款 86,400.00 元已提交待银行回单。','差额分析需在回单齐全后进行。'],
  exception:'计划与实际不合并计算；未到账金额不冲抵已付款金额。'},
];

export default function CashForecastReviewDemo() {
  const [selected,setSelected] = useState('draft');
  const [opinion,setOpinion] = useState('');
  const [preview,setPreview] = useState(false);
  const current = views.find(item=>item.id===selected);
  const valid = opinion.trim().length>1;
  return <main className="rv cfr-page">
    <header className="rv-top"><div><p className="rv-kicker">资金管理 / 资金预测</p><h1>资金预测与审阅</h1><p>计划草稿、审阅关注与实际对照分别查看；本页不提交计划、不发起付款。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

    <div className="rv-stats">
      <div className="rv-stat"><span>计划期间</span><strong>2026 年 12 月</strong><small>JZ-2026-12 · 第 2 版 · 未审批</small></div>
      <div className="rv-stat"><span>预计收付</span><strong>¥ 300,000 / ¥ 240,000</strong><small>计划差额 ¥ 60,000.00</small></div>
      <div className="rv-stat"><span>实际进度</span><strong>收款 1 笔 · 付款 1 笔</strong><small>均待银行回单核实</small></div>
      <div className="rv-stat"><span>责任岗</span><strong>资金主管 · 陈启</strong><small>编制 出纳 林明 · 审阅待出具</small></div>
    </div>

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
          <article className="stop"><strong>计划 ≠ 实际</strong>未取得银行回单的到账与付款不计入实际，也不冲抵已确认的收付金额。</article>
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
          <p>计划 JZ-2026-12 · 2026 年 12 月 · 第 2 版</p>
          <p>对应环节：{current.label}</p>
          <p>意见：{opinion.trim()}</p>
          <p>计划状态保持草稿，审阅结论未写入计划。</p>
          <p>本次填写不提交计划、不发布版本、不生成付款单；意见仅留在本页草稿。</p>
        </div>:<p className="rv-note" style={{marginTop:10}}>填写后可预览意见草稿。</p>}
        <p className="rv-note" style={{marginTop:10}}>本次填写不提交计划、不发布版本、不触发付款；计划金额不代表实际收付。</p>
        <div className="rv-links"><a href="#fund-plan-preview">资金计划对照 →</a><a href="#payments">收付款工作区 →</a></div>
      </section>
    </div>
  </main>;
}
