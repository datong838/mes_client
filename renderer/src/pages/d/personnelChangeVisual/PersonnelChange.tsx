// @ts-nocheck — 视觉稿移植（九十五节）
import React, {useState} from 'react';
import './personnelChange.css';
import '../peopleTaskRoute/peopleShell.css';

// 2026-12-11 Q94：原来这里是编造的当前任职（编造任职编号、编造员工编号、编造岗位/班组、编造人事专员姓名）。
// 真库 employee 4,030 行、employment_assignment 1,039 行，是真实数据 —— 改为读 page/people-reality。
const PEOPLE_API='/api/tnet/page/people-reality';
const isPlaceholder=v=>!v||String(v).startsWith('LEGACY_DEFAULT');
const buildAssignment=a=>a?{code:'（任职编号未取得）',employee:`${a.employeeName||'未取得'} · ${a.employeeCode||'未取得'}`,position:'岗位未取得',team:isPlaceholder(a.departmentName)?'归属部门未取得（迁移占位）':a.departmentName,period:a.validFrom?`${a.validFrom} 至今`:'时段未取得',owner:'未指定责任岗',status:'在岗（按任职记录）'}:{code:'未取得',employee:'未取得',position:'未取得',team:'未取得',period:'未取得',owner:'未指定责任岗',status:'未取得'};

export default function PersonnelChange(){const [sel,setSel]=React.useState(0);
 const [real,setReal]=React.useState(null);
 React.useEffect(()=>{let alive=true;fetch(PEOPLE_API,{headers:{Accept:'application/json'}})
  .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
  .then(d=>{if(alive)setReal(d);}).catch(e=>{if(alive)setReal({error:String((e&&e.message)||e)});});
  return()=>{alive=false;};},[]);
 const assignments=Array.isArray(real?.assignments)?real.assignments:[];
 const currentAssignment=buildAssignment(assignments[0]);
 const [position,setPosition]=useState('');
 const [team,setTeam]=useState('');
 const [date,setDate]=useState('');
 const [reason,setReason]=useState('');
 const [preview,setPreview]=useState(false);
 const valid=position.trim()&&team.trim()&&date;
 const change=(setter,value)=>{setter(value);setPreview(false);};
 return <main className="pcd-page pcd-personnel"><header className="pcd-head"><div><p>人事工作台 / 任职变更</p><h1>任职变更草稿</h1><span>填写拟调整的岗位、班组与生效日期，预览前后资料。</span></div><a href="#people-journey">返回人事跟进</a></header><p className="pcd-notice">本页只做变更草稿预览：预览不会提交变更、不会生效任职、不会改写原任职记录，也不影响工资与成本归属。</p><div className="pq-todo">{assignments.length?assignments.slice(0,2).map((a,i)=><button type="button" key={a.employeeCode+i} className="pq-todo-item" aria-pressed={sel===i} onClick={()=>{setSel(i);setPreview(false);}}><span className="pq-todo-line"><strong>{a.employeeCode||'未取得'}</strong><em>现有任职</em></span><span>{`${a.employeeName||'未取得'} · ${isPlaceholder(a.departmentName)?'归属部门未取得':a.departmentName}`}</span><span className="pq-todo-meta"><span>任职时段 <b>{a.validFrom||'未取得'} 至今</b></span><span>责任岗 <b>未指定</b></span></span></button>):<p role="status">现有数据没有任职记录，本页不预置变更草稿。</p>}</div><div className="pcd-grid"><section className="pcd-card"><h2>当前任职</h2><dl><div><dt>任职编号</dt><dd>{currentAssignment.code}</dd></div><div><dt>员工</dt><dd>{currentAssignment.employee}</dd></div><div><dt>当前岗位</dt><dd>{currentAssignment.position}</dd></div><div><dt>当前班组</dt><dd>{currentAssignment.team}</dd></div><div><dt>所属期间</dt><dd>{currentAssignment.period}</dd></div><div><dt>责任岗</dt><dd>{currentAssignment.owner}</dd></div><div><dt>状态</dt><dd>{currentAssignment.status}</dd></div></dl></section><section className="pcd-card"><h2>拟调整资料</h2><label>拟调整岗位<input value={position} onChange={e=>change(setPosition,e.target.value)} placeholder="填写岗位"/></label><label>拟调整班组<input value={team} onChange={e=>change(setTeam,e.target.value)} placeholder="填写班组"/></label><label>拟生效日期<input type="date" value={date} onChange={e=>change(setDate,e.target.value)}/></label><label>调整说明<textarea rows="3" value={reason} onChange={e=>change(setReason,e.target.value)} placeholder="填写岗位或班组调整说明（如有）" /></label><button type="button" onClick={()=>setPreview(true)}>预览前后对照</button>{preview&&!valid&&<p className="pcd-error" role="status">请填写岗位、班组和拟生效日期。</p>}</section></div>{preview&&valid&&<section className="pcd-card pcd-preview" aria-live="polite"><div className="pcd-title"><h2>变更对照</h2><span>草稿未提交</span></div><div className="pcd-comparison"><div><strong>当前任职</strong><p>编号：{currentAssignment.code}</p><p>岗位：{currentAssignment.position}</p><p>班组：{currentAssignment.team}</p><p>期间：{currentAssignment.period}</p></div><div><strong>拟调整</strong><p>草稿编号：未取得（提交后由服务端生成）</p><p>岗位：{position}</p><p>班组：{team}</p><p>拟生效：{date}</p></div></div><div className="pq-exception"><article className="warn"><strong>草稿生效与实际生效分开</strong><p>本页只生成草稿对照；正式生效须由人事岗位提交并经审批后按拟生效日期落库，不以预览代替生效。</p></article><article className="stop"><strong>改岗不搬动工资与成本归属</strong><p>行政归口、岗位和班组变更不改写历史劳动、工资与成本记录；已发生期间仍按当时任职归属计算。</p></article><article className="ok"><strong>原任职记录保留</strong><p>原任职 {currentAssignment.code} 按原时段继续保留，不因本次草稿删除或重写。</p></article></div><div className="pcd-followup"><strong>后续核对</strong><p>调整说明：{reason.trim()||'尚未填写'}</p><p>请人事核对任职资料，并由相关岗位分别核对资格和排班。</p><a href="#people">查看人员工作区 →</a><small>进入后请重新选择人员，资料不会自动带入。</small></div><div className="pq-outcome"><strong>变更草稿预览（未编号）</strong><p>拟生效期间：{date||'日期待填写'} · 责任岗：未指定 · 状态：草稿未提交</p><p>本次填写不提交变更、不生效任职、不改写原任职记录，也不调整工资、成本与库存归属。</p></div><small>用于本页预览，当前任职未改变。</small></section>}</main>;
}
