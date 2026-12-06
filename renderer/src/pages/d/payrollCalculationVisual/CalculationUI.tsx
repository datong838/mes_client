// @ts-nocheck — 视觉稿移植（九十节）
import React,{useId,useState} from 'react';
export function Hint({text,children}){const id=useId();const[off,set]=useState(false);return <span className="calc-hint" data-off={off||undefined} onMouseLeave={()=>set(false)} onBlur={()=>set(false)} onKeyDown={e=>{if(e.key==='Escape'&&!off){set(true);e.stopPropagation();}}}>{React.cloneElement(children,{'aria-describedby':id})}<span role="tooltip" id={id}>{text}</span></span>}
export const Field=({label,children})=><label className="calc-field"><span>{label}</span>{children}</label>;
export const Value=({value,suffix=''})=><span>{value===null||value===undefined?'NULL · 未知，不补0':String(value)+suffix}</span>;
export const Read=({checked,onChange,disabled})=><label className="calc-check"><input type="checkbox" checked={!!checked} disabled={disabled} onChange={e=>onChange(e.target.checked)}/>我已查阅本任务完整来源、范围、政策和异常；查阅不代批准/支付/修复或真实完整性证明。</label>;
export function RunReceipt({run}){return <><p>{run.command} / {run.av} / {run.unit}<br/>原请求号{run.key}</p><p className="inline-note">合成冻结结果摘要；别名不可作真实UUID/DocRef，真实来源/Schema/digest和全部协议未生产或验证。</p><dl className="facts calc-facts">{Object.entries(run.result).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{Array.isArray(v)?v.join('；'):String(v)}</dd></div>)}</dl><p>此结果只草算。没有statement/basis或银行效力，也未自动处理申诉。</p></>}
