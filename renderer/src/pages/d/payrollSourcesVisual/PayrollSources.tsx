// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './payrollSources.css';
import '../peopleTaskRoute/peopleShell.css';

// 2026-12-10 Q68：原来四条来源写死编号、168 小时、30 元/小时、¥5,040、补贴 ¥500 与四位经办人。
// 实测 payroll_run 1 行 / payroll_line 1 行都是迁移占位，工资一次都没算过；labor_entry 455,534 行是真实工时，
// 但没有小时工资率来源，所以金额一律「未取得」。编号由服务端落库时生成，本页不预造。
const sources=[
 {id:'hours',code:'工时来源（未编号）',name:'工时记录',value:'见 labor_entry（行数现算）',amount:'工时金额未取得',status:'待核对',period:'按实际工资月',owner:'班组记录岗（未分配）',detail:'工时由班组记录整理，出勤和异常时段尚需核对；没有小时工资率，不能折算金额。',next:'人事与班组核对工时记录，再由薪资岗取得计价依据。'},
 {id:'rate',code:'计价依据（未编号）',name:'计价依据',value:'未取得',amount:'适用期间未确认',status:'资料未齐',period:'按实际工资月',owner:'薪资岗（未分配）',detail:'库里没有小时工资率或计件单价来源，草算无法折算。',next:'薪资岗位取得并核对计价依据及适用时间。'},
 {id:'commission',code:'提成资料（未编号）',name:'提成资料',value:'待补充',amount:'提成金额未取得',status:'资料未齐',period:'按实际工资月',owner:'销售主管（未分配）',detail:'本次提成金额尚未取得，按缺失保持待补，不以零代替。',next:'相关岗位补充提成依据后再核对。'},
 {id:'other',code:'其他待核资料（未编号）',name:'其他待核资料',value:'待核对',amount:'补贴与调整未取得',status:'待核对',period:'按实际工资月',owner:'人事岗（未分配）',detail:'补贴与调整资料尚需逐项核对；没有登记就没有金额。',next:'人事与财务岗位核对相关资料。'},
];
const exceptions=[
 {tone:'stop',title:'缺项保持待补，不以零代替',text:'提成资料未取得时保持"资料未齐"，不按零元入算，也不生成完整工资；补齐来源后需重新草算。'},
 {tone:'warn',title:'草算 ≠ 发布 ≠ 支付',text:'来源核对完成后只是形成草算草稿；草算还需独立复核才能发布，发布后资金仍由财务单独核实支付。'},
 {tone:'',title:'共享分摊按并列贡献分列',text:'多人共同贡献的项目按各自贡献量分列，不把整项金额挂在单一来源上；缺项不摊到他人。'},
 {tone:'ok',title:'来源变更不改历史',text:'更正后的来源只影响后续草算，不重写已发布期间的工资与已支付记录。'},
];
export default function PayrollSources({onBack}){
 // 2026-12-11 Q94：原来摘要写死员工姓名与编号、班组、草算编号与草算期间。
 // 真库 employee 4,030 行是真的，工资草算只有 1 行迁移占位 —— 改读 page/people-reality。
 const [real,setReal]=React.useState(null);
 React.useEffect(()=>{let a=true;fetch('/api/tnet/page/people-reality',{headers:{Accept:'application/json'}})
  .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
  .then(d=>{if(a)setReal(d);}).catch(e=>{if(a)setReal({error:String((e&&e.message)||e)});});
  return()=>{a=false;};},[]);
 const staff=Array.isArray(real?.employees)?real.employees:[];
 // P10/F33：工时行数原誊写死 455,534，改 people-reality.summary.laborEntries 现算
 const laborText=real?.summary&&typeof real.summary.laborEntries==='number'?`见 labor_entry（${real.summary.laborEntries.toLocaleString('zh-CN')} 行）`:'见 labor_entry（行数读取中…）';
 const curVal=id=>id==='hours'?laborText:current.value;
 const emp=staff[0];
 const empText=emp?`${emp.name} · ${emp.code}`:'未取得';
 const [selected,setSelected]=useState('hours');const [notes,setNotes]=useState({hours:'',rate:'',commission:'',other:''});const current=sources.find(item=>item.id===selected);
 return <main className="payroll-sources-demo"><header className="ps-head"><div><p>人事工作台 / 工资草算</p><h1>工资草算来源</h1><span>查看工时、计价、提成和待核资料。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#people-journey')}>返回人员跟进</button></header>
 <section className="ps-summary"><div><span>员工</span><strong>{empText}</strong><small>{staff.length?`现有数据在册员工 ${Number(real?.summary?.employees||0).toLocaleString('zh-CN')} 人`:'现有数据员工读取失败'}</small></div><div><span>草算期间</span><strong>未取得</strong><small>{`草算编号未取得（payroll_run ${Number(real?.summary?.payrollRuns||0)} 行，迁移占位）`}</small></div><div><span>当前状态</span><strong>草算未发布</strong><small>支付情况另行核对</small></div></section><p className="ps-note">本页只读工资草算来源并可填写核对草稿：查看不会提交薪资、不会发布工资，也不会发起支付。</p>
 <div className="pq-todo">{sources.map(item=><button type="button" key={item.code} className="pq-todo-item" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span className="pq-todo-line"><strong>{item.code}</strong><em>{item.status}</em></span><span>{item.name} · {emp?`${emp.name} ${emp.code}`:'未取得'}</span><span className="pq-todo-meta"><span>金额/数量 <b>{item.amount}</b></span><span>期间 <b>{item.period}</b></span><span>责任岗 <b>{item.owner}</b></span></span></button>)}</div>
 <div className="ps-grid"><section className="ps-panel"><h2>选择来源</h2><p>分别查看来源内容和待核状态。</p><div className="ps-options" role="group" aria-label="选择工资草算来源">{sources.map(item=><button type="button" key={item.id} aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)}><span><strong>{item.code}</strong><small>{item.name} · {item.id==='hours'?laborText:item.value}</small><small>{item.period} · {item.owner}</small></span><em>{item.status}</em></button>)}</div></section>
 <section className="ps-panel" aria-live="polite"><div className="ps-title"><div><p className="ps-kicker">工资草算 · 期间未取得</p><h2>{current.code}</h2><p className="ps-sub">{current.name}</p></div><span className="ps-status">{current.status}</span></div><p>{current.detail}</p><dl className="ps-facts"><div><dt>来源编号</dt><dd>{current.code}</dd></div><div><dt>来源内容</dt><dd>{curVal(current.id)}</dd></div><div><dt>金额/数量</dt><dd>{current.amount}</dd></div><div><dt>所属期间</dt><dd>{current.period}</dd></div><div><dt>责任岗</dt><dd>{current.owner}</dd></div><div><dt>资料状态</dt><dd>{current.status}</dd></div><div><dt>草算状态</dt><dd>未发布</dd></div></dl><div className="pq-exception">{exceptions.map(item=><article key={item.title} className={item.tone}><strong>{item.title}</strong><p>{item.text}</p>{item.title==='草算 ≠ 发布 ≠ 支付'&&<button className="ui-assist-hint" type="button" onClick={()=>{window.dispatchEvent(new CustomEvent('mes-chat-open',{detail:{theme:'draft-calc-not-publish'}}));}}>？助手提示</button>}</article>)}</div><div className="ps-next"><strong>下一步</strong><p>{current.next}</p></div><details className="ps-draft"><summary>填写{current.name}核对草稿</summary><p>各来源分别填写，仅本页预览，不改变来源状态。</p><label>核对事项<textarea rows="3" value={notes[selected]} onChange={e=>setNotes({...notes,[selected]:e.target.value})} placeholder="填写需要核对的事项" /></label>{notes[selected].trim()?<div className="ps-draft-preview" aria-live="polite"><strong>{current.code} {current.name} · 核对草稿</strong><p>{empText} · 期间未取得</p><p>来源内容：{curVal(current.id)} · {current.status}</p><p>核对事项：{notes[selected]}</p><small>草算未发布；本页预览不提交薪资、不发布工资，也不付款。</small></div>:<p>尚未填写核对事项。</p>}</details><div className="pq-outcome"><strong>{current.code} · {current.name}</strong><p>当前状态：{current.status} · 所属期间 {current.period} · 责任岗 {current.owner}</p><p>本次填写不补交资料、不提交草算、不发布工资，也不产生任何支付。</p></div><small>工资草算与实际支付分别核对；进入工作区后请重新选择员工及期间。</small><a href="#people-journey">查看人员跟进 <span aria-hidden="true">→</span></a><a className="ps-payroll-link" href="#payroll-calculation">进入工资草算工作区 <span aria-hidden="true">→</span></a></section></div></main>;
}
