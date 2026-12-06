// @ts-nocheck — 视觉稿移植（九十一节）
import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
export function Hint({text,children}){
 const id=useId(),[open,set]=useState(false),anchor=useRef(null),tip=useRef(null),[position,setPosition]=useState({left:12,top:12});
 useLayoutEffect(()=>{
  if(!open)return;
  const a=anchor.current?.getBoundingClientRect(),t=tip.current?.getBoundingClientRect();
  if(a&&t)setPosition({left:Math.max(12,Math.min(a.left,window.innerWidth-t.width-12)),top:Math.max(12,Math.min(a.bottom+8,window.innerHeight-t.height-12))});
 },[open,text]);
 useEffect(()=>{
  if(!open)return;
  const hide=()=>set(false),key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();set(false);}};
  document.addEventListener('keydown',key,true);document.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
  return()=>{document.removeEventListener('keydown',key,true);document.removeEventListener('scroll',hide,true);window.removeEventListener('resize',hide);};
 },[open]);
 return <span ref={anchor} className="improve-hint" onMouseEnter={()=>set(true)} onMouseLeave={()=>set(false)} onFocus={()=>set(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))set(false);}}>{React.cloneElement(children,{'aria-describedby':open?id:undefined})}{open&&createPortal(<span ref={tip} id={id} role="tooltip" className="improve-tooltip" style={{position:'fixed',left:position.left,top:position.top,bottom:'auto',minWidth:0,width:'min(330px, calc(100vw - 24px))',boxSizing:'border-box',zIndex:800}}>{text}</span>,document.body)}</span>;
}
export function Field({label,children}){return <label className="improve-field"><span>{label}</span>{children}</label>}
export function Button({text,children,...props}){return <Hint text={text}><button className="button" {...props}>{children}</button></Hint>}
