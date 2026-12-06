// @ts-nocheck — 视觉稿移植（九十节）
import React,{useId,useState} from 'react';
export function Hint({text,children}){const id=useId(),[open,set]=useState(false);return <span className="docrev-hint" onMouseEnter={()=>set(true)} onMouseLeave={()=>set(false)} onFocus={()=>set(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))set(false);}} onKeyDown={e=>{if(e.key==='Escape'&&open){e.stopPropagation();set(false);}}}>{React.cloneElement(children,{'aria-describedby':open?id:undefined})}{open&&<span id={id} role="tooltip" className="docrev-tooltip">{text}</span>}</span>}
export function Field({label,children}){return <label className="docrev-field"><span>{label}</span>{children}</label>}
export function Button({text,children,...props}){return <Hint text={text}><button className="button" {...props}>{children}</button></Hint>}
