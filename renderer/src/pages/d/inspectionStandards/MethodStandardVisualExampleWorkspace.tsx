// @ts-nocheck — 视觉稿移植（八十九节）
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {createMethodStandardVisualExample} from './methodStandardVisualExample';
import MethodStandardVisualWorkspace from './MethodStandardVisualWorkspace';
export default function MethodStandardVisualExampleWorkspace(){const [handoff,setHandoff]=useWorkspaceState('quality.method-standard.independent-example',null);return <>{!handoff?<section className="method-standard-workspace"><h1>独立标准交互案例</h1><p>新建标准演练记录。固定方法与上游发布仅为本案例前提，不接旧会话或企业来源。</p><button onClick={()=>setHandoff(createMethodStandardVisualExample())}>开始独立标准交互演练</button></section>:<MethodStandardVisualWorkspace handoff={handoff}/>}</>;}
