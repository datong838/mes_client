// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import './billTracking.css';
import '../financeTaskRouteVisual/reviewShell.css';
import {useBillTracking} from './useBillTracking';

/**
 * 承兑票据跟进（设计版式不动，数据换真）
 *
 * 真实来源：/api/tnet/billTracking（老库 hkhl 货款回笼 1,601 行 = 1,601 张票据）
 *   · 张数 / 合计金额 / 已结清 / 已出票 / 付款日覆盖 / 收款方数量 —— 全部来自服务端全量 summary
 *   · 票面到期日、保管人、保管位置、责任岗 —— 老库没有这些字段，显示「来源缺失」
 *   · 贴现 / 背书 / 作废 —— 老库无记录，不编数
 * 版式、环节划分、提示语保持原设计；只有数据来源换成真实值。
 */
const money = (value) => Number(value || 0).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const pct = (value) => `${Number(value || 0).toFixed(1)}%`;

const buildStages = (s, cur) => [
  {id:'holding',label:'票据持有',status: s.issued ? `${s.issued} 张未结清` : '待读取',tone:'done',title:'核对持有与保管',
   detail:'票据由企业持有并登记入票据柜，保管人、票面要素与账户资料需逐项核对。',
   facts:[
     ['票据张数', s.bills ? `${s.bills.toLocaleString('zh-CN')} 张` : '—'],
     ['票面合计', s.bills ? `¥ ${money(s.amountTotal)}` : '—'],
     ['最近出票日', s.latestIssue || '—'],
     ['出票行有值', `${s.withDrawer.toLocaleString('zh-CN')} / ${s.bills.toLocaleString('zh-CN')} 张`],
     ['保管人 / 保管位置', '来源缺失（现有数据没有票据保管台账）']],
   next:'到期前再次核对票面要素与收款账户。'},
  {id:'maturity',label:'到期提示付款',status: s.withPayDate ? `${s.withPayDate} 张有付款日` : '无付款记录',tone:'wait',title:'核对待办事项与时限',
   detail:'到期日前 10 个工作日准备提示付款资料，逾期提示需另附说明。',
   facts:[
     ['票面到期日', '来源缺失（现有数据没有到期日字段）'],
     ['付款日登记', s.withPayDate ? `${s.withPayDate.toLocaleString('zh-CN')} 张 · 覆盖 ${pct(s.payDateCoveragePct)}` : '无'],
     ['付款日范围', s.payDateMin ? `${s.payDateMin} ~ ${s.payDateMax}` : '—'],
     ['当前进度', s.issued ? `已出票未结清 ${s.issued.toLocaleString('zh-CN')} 张` : '—'],
     ['本期事项', '现有数据只有付款日，无票面到期日；提示付款窗口按原件核定']],
   next:'窗口期内提交提示付款资料，回单另行登记。'},
  {id:'discount',label:'贴现',status:'现有数据没有记录',tone:'',title:'核对贴现方式',
   detail:'贴现是提前取得资金的方式，贴现办理成功不等于款项已到账，需以银行回单为准。',
   facts:[
     ['贴现银行', '来源缺失（现有数据没有贴现台账）'],
     ['贴现息', '未计算'],
     ['预计到账', '未确定'],
     ['当前进度', `现有数据 ${F('cashFlowDocs')} 张资金流水对应的票据无一条贴现记录`],
     ['本期事项', '贴现须另建台账后才能登记']],
   next:'如需贴现，先取得贴现报价再比较资金成本。'},
  {id:'endorse',label:'背书',status:'现有数据没有记录',tone:'',title:'核对背书链条',
   detail:'背书转让需被背书人确认接收，背书完成前票据仍在企业名下。',
   facts:[
     ['被背书人', '来源缺失（现有数据没有背书记录）'],
     ['背书日期', '未确定'],
     ['票据状态', s.bills ? `已出票 ${s.issued.toLocaleString('zh-CN')} / 已结清 ${s.settled.toLocaleString('zh-CN')}` : '—'],
     ['当前进度', '未发起'],
     ['本期事项', '背书须另办并留存被背书人确认']],
   next:'背书须经审批并留存被背书人确认记录。'},
  {id:'collection',label:'收款到账',status: s.settled ? `已结清 ${s.settled} 张` : '未记录',tone:'',title:'核对到账结果',
   detail:'以银行回单登记到期收款，未取得回单前不确认资金到账。',
   facts:[
     ['已结清张数', s.bills ? `${s.settled.toLocaleString('zh-CN')} 张` : '—'],
     ['未结清张数', s.bills ? `${s.issued.toLocaleString('zh-CN')} 张` : '—'],
     ['收款方数量', s.bills ? `${s.payees.toLocaleString('zh-CN')} 家` : '—'],
     ['当前票据', cur ? `${cur.billNo} · ¥ ${money(cur.amount)}（${cur.status === 'SETTLED' ? '已结清' : '已出票'}）` : '—'],
     ['本期事项', '结清判定按「有无付款日」派生，非银行回单状态']],
   next:'到期提示付款后按回单登记到账。'},
];
const methods = ['维持持有','准备到期提示付款','申请贴现','背书转让'];

export default function BillTracking() {
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const {summary, rows, loading, error} = useBillTracking();
  const [selected,setSelected]=useState('holding');
  const [method,setMethod]=useState('准备提示付款');
  const [note,setNote]=useState('');
  const [preview,setPreview]=useState(false);
  const cur = rows[0] || null;
  const stages = buildStages(summary, cur);
  const current = stages.find(item=>item.id===selected) || stages[0];
  const valid = note.trim().length>1;
  const sourceNote = loading ? '正在读取现有数据票据…' : error ? `现有数据票据读取失败：${error}` : '';
  return <main className="rv btd-page">
    <header className="rv-top"><div><p className="rv-kicker">资金与票据 / 承兑票据</p><h1>承兑票据跟进</h1><p>按环节核对票据状态、办理方式和实际结果；本页只登记跟进意见，不办理贴现、背书或收款。</p>
      {sourceNote && <p role="status">{sourceNote}</p>}</div><a className="rv-back" href="#finance-task-route">返回财务工作台</a></header>

    <div className="rv-stats" style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:10}}>
      <div className="rv-stat"><span>票据张数</span><strong>{loading ? '…' : summary.bills.toLocaleString('zh-CN')}</strong><small>货款回笼逐行</small></div>
      <div className="rv-stat"><span>票面合计</span><strong>{loading ? '…' : `¥ ${money(summary.amountTotal)}`}</strong><small>汇率全为 1</small></div>
      <div className="rv-stat"><span>已结清 / 未结清</span><strong>{loading ? '…' : `${summary.settled.toLocaleString('zh-CN')} / ${summary.issued.toLocaleString('zh-CN')}`}</strong><small>按有无付款日</small></div>
      <div className="rv-stat"><span>收款方</span><strong>{loading ? '…' : `${summary.payees.toLocaleString('zh-CN')} 家`}</strong><small>出票行 {summary.withDrawer.toLocaleString('zh-CN')} 张</small></div>
    </div>

    <div className="rv-cols">
      <section className="rv-card">
        <h2>本期待办环节</h2>
        <p>持有、到期、贴现、背书与收款分别记录，不互相推定。</p>
        <div className="rv-todo">{stages.map(item=><button type="button" key={item.id} className="rv-todo-item" aria-pressed={selected===item.id} onClick={()=>{setSelected(item.id);setPreview(false);}}>
          <span className="rv-todo-line"><strong>{item.label}</strong><em className={'rv-tag '+(item.tone||'')}>{item.status}</em></span>
          <span className="rv-todo-meta"><span>{cur ? `${cur.billNo} · ¥ ${money(cur.amount)}` : '票据来源缺失'}</span><span>{item.facts[3][1]}</span></span>
        </button>)}</div>
        <div className="rv-note warn" style={{marginTop:11}}><strong>易混事项</strong> 贴现到账属于筹资结果，到期收款属于票据兑付；两者不能相互替代，也不能合并登记。</div>
      </section>

      <section className="rv-card" aria-live="polite">
        <h2>{current.label} · {current.title}</h2>
        <p>{current.detail}</p>
        <dl className="rv-facts">{current.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <div className="rv-exception">
          <article className={current.id==='collection'?'stop':'warn'}><strong>本环节的例外处理方式</strong>{current.id==='discount'?'贴现办理成功不等于款项到账；须以银行受理回单为准，预计到账金额在报价确认前不写入计划。':current.id==='endorse'?'背书完成前票据仍在企业名下；被背书人未确认接收时，不视为已转让，也不减少原债务。':current.id==='collection'?'未取得银行回单前不确认资金到账，也不登记应收核销；本页的「已结清」是按付款日派生，不是回单状态。':current.id==='maturity'?'票面到期日与付款日是两项不同日期；现有数据只有付款日，到期日必须按票据原件核定，不代签逾期说明。':'持有中不等于已可兑付；票面金额不随保管、核对或观察记录而改变。'}</article>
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
          <p>{cur ? `票据 ${cur.billNo} · 票面 ¥ ${money(cur.amount)} · 出票 ${cur.issueDate || '来源缺失'} · 付款日 ${cur.dueDate || '来源缺失'}` : '未选定票据'}</p>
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
