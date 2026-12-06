// @ts-nocheck — 视觉稿通用件移植（八十四节）
import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {hintPlacement} from './hintPlacement';
// Explanations accompany the parent control; they do not replace its visible label.
export default function ContextHint({text,children,className,tabIndex,style,anchorToChild=false,placement='auto',pointerThrough=false}){
 const id=useId(),[open,setOpen]=useState(false),anchor=useRef(null),tip=useRef(null),[position,setPosition]=useState({left:12,top:12});
 useLayoutEffect(()=>{if(!open)return;const target=anchorToChild?(anchor.current?.contains(document.activeElement)?document.activeElement:anchor.current?.firstElementChild):anchor.current,a=target?.getBoundingClientRect(),t=tip.current?.getBoundingClientRect();if(a&&t)setPosition(hintPlacement(a,t,{width:innerWidth,height:innerHeight},placement));},[open,text,anchorToChild,placement,position.width]);
 useEffect(()=>{if(!open)return;const hide=()=>setOpen(false),key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide();}},scroll=()=>{
  // Keyboard focus can scroll its own control into view. Keep that help readable.
  if(!anchor.current?.contains(document.activeElement)){hide();return;}
  const target=anchorToChild?(anchor.current?.contains(document.activeElement)?document.activeElement:anchor.current?.firstElementChild):anchor.current,a=target?.getBoundingClientRect(),t=tip.current?.getBoundingClientRect();
  if(!a||!t||a.bottom<=0||a.top>=innerHeight||a.right<=0||a.left>=innerWidth){hide();return;}
  setPosition(hintPlacement(a,t,{width:innerWidth,height:innerHeight},placement));
 };document.addEventListener('keydown',key,true);document.addEventListener('scroll',scroll,true);window.addEventListener('resize',hide);window.addEventListener('hashchange',hide);return()=>{document.removeEventListener('keydown',key,true);document.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',hide);window.removeEventListener('hashchange',hide);};},[open,anchorToChild,placement]);

 return <span ref={anchor} className={className} tabIndex={tabIndex} aria-label={tabIndex!==undefined?text:undefined} aria-describedby={tabIndex!==undefined&&open?id:undefined} style={{display:'inline-flex',minWidth:0,...style}} onMouseEnter={()=>setOpen(true)} onMouseLeave={()=>setOpen(false)} onFocus={e=>{setOpen(true);if(anchorToChild&&tip.current){const a=e.target.getBoundingClientRect(),t=tip.current.getBoundingClientRect();setPosition(hintPlacement(a,t,{width:innerWidth,height:innerHeight},placement));}}} onBlur={e=>{if(!anchor.current?.contains(e.relatedTarget))setOpen(false);}}>{React.Children.map(children,child=>React.isValidElement(child)?React.cloneElement(child,{'aria-describedby':open?id:undefined}):child)}{open&&createPortal(<span ref={tip} role="tooltip" id={id} style={{position:'fixed',left:position.left,top:position.top,pointerEvents:pointerThrough||position.overlapsAnchor?'none':'auto',zIndex:900,width:position.width??'min(330px, calc(100vw - 24px))',maxHeight:placement==='right'?'calc(100vh - 24px)':undefined,overflowY:placement==='right'?'auto':undefined,boxSizing:'border-box',padding:12,borderRadius:8,background:'#233b50',color:'#fff',fontSize:13,lineHeight:1.7,boxShadow:'0 8px 24px #172d4026'}}>{text}</span>,document.body)}</span>;
}
