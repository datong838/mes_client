// @ts-nocheck — 视觉稿移植（八十九节）
import '../../../components/visualShared/workspaceSourceSwitch.css';
import React from 'react';
import {useWorkspaceSnapshot,useWorkspaceState} from '../customerDemand/WorkspaceSession';
import QualityWorkspace from './QualityWorkspace';
import StandardResultDispositionIntake from './StandardResultDispositionIntake';
import SameOrderReturnIntake from './SameOrderReturnIntake';
export default function QualityEntry(){
 const offer=useWorkspaceSnapshot('quality.standard-result.disposition.offer');
 const [mode,setMode]=useWorkspaceState('quality.disposition.source.mode','independent');
 return <><div className="inventory-source-switch"><label>本次质量处置来源<select aria-label="本次质量处置来源" value={mode} onChange={e=>setMode(e.target.value)}>{offer&&<option value="same-result">本会话本批不通过结果 · 处置交接</option>}<option value="same-return">生产单余料退库 · 质量接收</option><option value="independent">独立隔离品与不合格处置案例</option></select></label><small>各来源分别核原件；独立案例的库存、批准或放行不能借给本单。</small>{!offer&&mode==='independent'&&<a href="#inspection">前往采样、原值与检验结果</a>}</div>{mode==='same-return'?<SameOrderReturnIntake/>:mode==='same-result'&&offer?<StandardResultDispositionIntake offer={offer}/>:<QualityWorkspace/>}</>;
}
