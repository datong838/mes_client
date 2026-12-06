// @ts-nocheck — 视觉稿移植
import React,{useState} from 'react';
import {observeEngineeringSources,readEngineeringFixedSource} from './engineeringSourceInventory';
const names={spec:'技术规格',route:'工艺路线',bom:'用料清单',quality:'质量要求'};
const states={missing:'尚未接入原拥有者',external_missing:'待质量域原件',owner_ended:'原拥有者已结束',denied:'当前无读取权限',pending_original:'原保存结果待核',received:'可读已收到原件',unsaved:'尚无已存原件'};
export default function EngineeringSourceInventoryView({sessions}){
 const [open,setOpen]=useState(false),[raw,setRaw]=useState(false),[selected,setSelected]=useState(null);
 // Deliberately recompute via private readers, never keep a raw observation in UI state.
 const observation=open?observeEngineeringSources(sessions):null;
 const fixed=open&&selected?readEngineeringFixedSource(sessions,selected.role,selected.revision):null;
 return <section className="surface spec-full-card" aria-label="四稿来源材料核对"><h3>交整包前：核四份原稿来源</h3><p>先核原拥有者和固定稿，再核规格、路线与用料的父链、单位和逐行引用。缺项交相应岗位补料，原保存待核先按原请求号读取。</p><button aria-expanded={open} onClick={()=>setOpen(x=>!x)}>核当前可读四稿材料</button>{observation&&<><p>本入口只接入当前页面持有的真实会话；其它页面尚未交入的原拥有者列为缺项。材料盘点尚不能提交整包。</p><dl>{Object.values(observation.roles).map(r=><div key={r.role}><dt>{names[r.role]}</dt><dd>{states[r.state]}；{['received','pending_original','unsaved'].includes(r.state)?<>本入口已收到 {r.records.length} 份固定记录。</>:<>原记录数量待核。</>}{r.reason}</dd>{r.latestReceived&&<dd>最近收到第{r.latestReceived.version}版；{r.currentHeadState==='current_received'?'已核本地当前头':'私有当前头尚未在本接口证明'}。</dd>}{r.fixedRecords.map(f=><button key={f.head.revision} onClick={()=>setSelected({role:r.role,revision:f.head.revision})}>核{names[r.role]}第{f.head.version}版固定原件</button>)}</div>)}</dl>{fixed&&<p role="status">{fixed.record?`正在核固定第${fixed.record.head.version}版；此选择不替换当前稿。`:`该固定原件当前不可读：${fixed.state}。`}</p>}<ul>{observation.diagnostics.map(x=><li key={x.code}>{x.state==='matched'?'已核一致':x.state==='mismatch'?'来源不一致':x.state==='observed'?'已观察':'待补核'}：{x.detail}</li>)}</ul><details><summary>下一责任与材料边界</summary><p>规格与路线的同父引用交工程编制岗核；质量完整原稿交质量域；正式政策、codec及来源登记由公共接口责任人提供。当前未取得的材料不按零或空集处理。查看材料不会保存新业务、查询未知结果或生成校验报告。</p></details><button aria-expanded={raw} onClick={()=>setRaw(x=>!x)}>查看只读材料与原命令</button>{raw&&<pre className="spec-full-original">{JSON.stringify({observation,selectedFixed:fixed},null,2)}</pre>}</>}</section>;
}
