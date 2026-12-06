// @ts-nocheck — 视觉稿移植
import React from 'react';

// Read only: all values and units come from the fixed publication packet.
function ParameterRows({rows,names}){
 return rows.map(row=><tr key={row.id}><td>{names.parameters[row.definition_id+':'+row.definition_revision_id]||'参数名称待核'}</td><td>{row.value_kind==='boolean'?(row.boolean_value===null||row.boolean_value===undefined?'未提供':row.boolean_value?'是':'否'):row.value_kind==='numeric'?(row.number_value??'未提供'):(row.text_value??'未提供')}</td><td>{row.value_kind==='numeric'?(names.units[row.uom_id]||'单位名称待核'):'—'}</td></tr>);
}
function ParameterTable({rows,names,caption}){
 return <div className="emt-table-scroll"><table><caption>{caption}</caption><thead><tr><th>参数</th><th>固定取值</th><th>单位</th></tr></thead><tbody><ParameterRows rows={rows} names={names}/></tbody></table></div>;
}
export default function EngineeringPublishedParameterDetails({content,names}){
 const {spec,route}=content;
 const stepLabel=id=>{const step=route.steps.find(x=>x.id===id);return step?`第${step.step_no}道 · ${names.operations[step.operation_type_id]||'工序名称待核'}`:'前序工序待核';};
 return <details><summary>查看规格与各工序参数</summary><ParameterTable rows={spec.parameters} names={names} caption="本版技术规格参数"/>{route.steps.map(step=>{
 const predecessors=route.dependencies.filter(x=>x.successor_step_id===step.id),parameters=route.parameterValues.filter(x=>x.route_step_id===step.id);
 return <section key={step.id}><h5>{stepLabel(step.id)}</h5><p>前序：{predecessors.length?predecessors.map(edge=>`${stepLabel(edge.predecessor_step_id)}（间隔${edge.lag_minutes}分钟）`).join('；'):'无前序工序'}。</p>{parameters.length?<ParameterTable rows={parameters} names={names} caption={`第${step.step_no}道工序固定参数`}/>:<p>本版未记录工序参数。</p>}</section>;
 })}</details>;
}
