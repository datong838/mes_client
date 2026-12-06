// @ts-nocheck — 视觉稿通用件移植（八十三节）
import React,{createContext,useContext,useState}from 'react';
import {createPortal}from 'react-dom';
import './designReviewTools.css';
const ToolTarget=createContext(null);
export function DesignReviewProvider({children}){const params=new URLSearchParams(window.location.search),enabled=params.get('designReview')==='1',[target,setTarget]=useState(null);return <ToolTarget.Provider value={enabled?target:null}>{children}{enabled&&<aside className="prototype-design-tools" aria-label="设计验证工具"><details open={params.get('planningReview')!=='start'}><summary>设计验证工具</summary><header><span>此面板属于设计工作环境，不属于产品界面。</span><a href={window.location.pathname+window.location.hash}>打开纯产品界面</a></header><div ref={setTarget}/></details></aside>}</ToolTarget.Provider>;}
export function DesignTool({title='验证条件',children}){const target=useContext(ToolTarget);return target?createPortal(<section className="prototype-design-tool"><h2>{title}</h2>{children}</section>,target):null;}
