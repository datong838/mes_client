// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './billTrackingDemo.css';
import '../financeTaskRouteVisual/reviewShell.css';

const stages = [
  {id:'holding',label:'票据持有',status:'持有中',tone:'done',title:'核对持有与保管',
   detail:'票据由企业持有并登记入票据柜，保管人、票面要素与账户资料需逐项核对。',
   facts:[['保管人','出纳 · 林明'],['保管位置','票据柜 03 · 已登记'],['票面要素','银行承兑汇票 · 城东支行'],['上次核对','2026-11-13'],['本期事项','本期无背书、无换开，持仓不变']],
   next:'到期前再次核对票面要素与收款账户。'},
  {id:'maturity',label:'到期提示付款',status:'待办理',tone:'wait',title:'核对待办事项与时限',
   detail:'到期日前 10 个工作日准备提示付款资料，逾期提示需另附说明。',
   facts:[['到期日','2027-02-28'],['提示付款窗口','2027-02-14 起'],['待备资料','票据原件、收款账户确认'],['当前进度','未到窗口期'],['本期事项','窗口期尚未开启，暂无待办']],
   next:'窗口期内提交提示付款资料，回单另行登记。'},
  {id:'discount',label:'贴现',status:'未办理',tone:'',title:'核对贴现方式',
   detail:'贴现是提前取得资金的方式，贴现办理成功不等于款项已到账，需以银行回单为准。',
   facts:[['贴现银行','未指定'],['贴现息','未计算'],['预计到账','未确定'],['当前进度','未提交申请'],['本期事项','本期未安排贴现']],
   next:'如需贴现，先取得贴现报价再比较资金成本。'},
  {id:'endorse',label:'背书',status:'未办理',tone:'',title:'核对背书链条',
   detail:'背书转让需被背书人确认接收，背书完成前票据仍在企业名下。',
   facts:[['被背书人','未指定'],['背书日期','未确定'],['票据状态','持有中'],['当前进度','未发起'],['本期事项','本期无背书计划']],
   next:'背书须经审批并留存被背书人确认记录。'},
  {id:'collection',label:'收款到账',status:'未记录',tone:'',title:'核对到账结果',
   detail:'以银行回单登记到期收款，未取得回单前不确认资金到账。',
   facts:[['应收金额','¥ 80,000.00'],['到账日期','未记录'],['收款账户','基本户 · 尾号 1234'],['当前进度','待到期待收'],['本期事项','本期未到期，无到账可登记']],
   next:'到期提示付款后按回单登记到账。'},
];
const methods = ['维持持有','准备到期提示付款','申请贴现','背书转让'];
const money=value=>value.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});

export default function BillTrackingDemo() {
  const [selected,setSelected]=useState('holding');
  const [method,setMethod]=useState('准备到期提示付款');
  const [note,setNote]=useState('');
  const [preview,setPreview]=useState(false);
  const current = stages.find(item=>item.id===selected);
  const valid = note.trim().length>1;
  return <main className="rv btd-page">
    <header className="rv-top"><div><p className="rv-kicker">资金与票据 / 承兑票据</p><h1>承兑票据跟进</h1><p>按环节核对票据状态、办理方式和实际结果；本页只登记跟进意见，不办理贴现、背书或收款。</p></div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

    <div className="rv-stats">
      <div className="rv-stat"><span>票据编号</span><strong>BILL-2026-010</strong><small>银行承兑汇票 · 城东支行</small></div>
      <div className="rv-stat"><span>票面金额</span><strong>¥ 80,000.00</strong><small>人民币 · 合同 CG-2026-0088</small></div>
      <div className="rv-stat"><span>到期日 / 期间</span><strong>2027-02-28</strong><small>剩余 106 天 · 持有期间 2026 年 11 月</small></div>
      <div className="rv-stat"><span>责任岗</span><strong>出纳 · 林明</strong><small>复核 资金主管 陈启</small></div>
    </div>

    <div className="rv-cols">
      <section className="rv-card">
        <h2>本期待办环节</h2>
        <p>持有、到期、贴现、背书与收款分别记录，不互相推定。</p>
        <div className="rv-todo">{stages.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setPreview(false);}}>
          <span className="rv-todo-line"><strong>{item.label}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
          <span className="rv-todo-meta"><span>BILL-2026-010 · ¥ 80,000.00</span><span>{item.facts[3][1]}</span></span>
        </button>)}</div>
        <div className="rv-note warn" style={{marginTop:11}}><strong>易混事项</strong> 贴现到账属于筹资结果，到期收款属于票据兑付；两者不能相互替代，也不能合并登记。</div>
      </section>

      <section className="rv-card" aria-live="polite">
        <h2>{current.label} · {current.title}</h2>
        <p>{current.detail}</p>
        <dl className="rv-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <div className="rv-exception">
          <article className={current.id==='collection'?'stop':'warn'}><strong>本环节的例外处理方式</strong>{current.id==='discount'?'贴现办理成功不等于款项到账；须以银行受理回单为准，预计到账金额在报价确认前不写入计划。':current.id==='endorse'?'背书完成前票据仍在企业名下；被背书人未确认接收时，不视为已转让，也不减少原债务。':current.id==='collection'?'未取得银行回单前不确认资金到账，也不登记应收核销；本期票据未到期，无到账可登记。':current.id==='maturity'?'到期日与提示付款窗口是两项不同日期；窗口未开启时不提前准备，也不代签逾期说明。':'持有中不等于已可兑付；票面金额不随保管、核对或观察记录而改变。'}</article>
          <article><strong>下一责任</strong>{current.next}</article>
        </div>
        <div className="rv-form">
          <label className="rv-field">拟处理方式
            <select value={method} onChange={event=>{setMethod(event.target.value);setPreview(false);}}>{methods.map(item=><option key={item} value={item}>{item}</option>)}</select>
          </label>
          <label className="rv-field">跟进说明
            <textarea rows="3" value={note} placeholder="填写本次核对结论、待补资料或与银行的沟通结果" onChange={event=>{setNote(event.target.value);setPreview(false);}}/>
          </label>
          <div className="rv-actions"><button type="button" className="rv-btn primary" disabled={!valid} onClick={()=>setPreview(true)}>预览跟进草稿</button></div>
        </div>
        {preview&&valid?<div className="rv-outcome"><strong>{current.label}跟进 · 草稿未提交</strong>
          <p>票据 BILL-2026-010 · 票面 ¥ 80,000.00 · 到期 2027-02-28 · 期间 2026 年 11 月</p>
          <p>拟处理方式：{method}</p>
          <p>跟进说明：{note.trim()}</p>
          <p>{method==='申请贴现'?'贴现申请提交后仍需银行受理与回单，草稿不代表资金到账。':method==='背书转让'?'背书需被背书人确认接收，草稿不代表票据已转让。':'草稿不改变票据状态与保管记录。'}</p>
          <p>本次填写不改变票据状态、不发起兑付、不产生资金到账，也不写入应收核销。</p>
        </div>:<p className="rv-note" style={{marginTop:10}}>{valid?'填写完成，可预览跟进草稿。':'填写跟进说明后可预览。'}</p>}
        <p className="rv-note" style={{marginTop:10}}>本页不办理票据、不发起转账、不改变票据状态；票面金额与到期日以票据原件为准。</p>
        <div className="rv-links"><a href="#payments">收付款工作区 →</a><a href="#foreign-currency-match-demo">外币核销对照 →</a><a href="#finance-task-route">财务工作台 →</a></div>
      </section>
    </div>
  </main>;
}
