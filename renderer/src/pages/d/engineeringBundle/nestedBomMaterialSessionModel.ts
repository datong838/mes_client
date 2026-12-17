// @ts-nocheck — 视觉稿移植
// Local synthetic material/session model; derived from the separately preserved phase 2 candidate.
import catalog from './nestedRuntimeGrammar.json' with {type:'json'};
import {bomSources,readBomMaterial} from './bomSessionModel';
import {readRouteMaterial} from './routeSessionModel';
import {contentHash,stable} from './draftModel';
const owners=new WeakMap(),clone=x=>structuredClone(x),uid=()=>crypto.randomUUID();
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
const state=(state,reason)=>freeze({state,reason,materials:null});
function baseObservation(o){
 const bom=readBomMaterial(o.bom),route=readRouteMaterial(o.route);
 if(bom.state==='denied'||route.state==='denied')return {state:'denied'};
 if(bom.state==='owner_ended'||route.state==='owner_ended')return {state:'owner_ended'};
 if(!bom.current||!route.current||bom.pending||route.pending)return {state:'pending_or_missing_original'};
 if(bom.routeOwner!==route.owner||bom.current.head.body.routeDraft.id!==route.current.head.id||bom.current.head.body.routeDraft.expectedVersion!==route.current.head.version)return {state:'parent_changed'};
 if(route.sourceObservation?.state==='linked_spec_changed_or_unavailable')return {state:'parent_changed'};
 return {state:'readable',bomRevision:bom.current.head.revision,routeRevision:route.current.head.revision,bomAuthority:bom.authority,routeAuthority:route.authority,source:route.sourceObservation,cohort:route.cohort,tenantId:route.tenantId};
}
export async function createNestedBomMaterialCase(bomState,routeState,{scenario='shared_dag'}={}){
 const scenarios=['shared_dag','fractional_basis','cycle','missing_node','partial_source','wrong_material_spec','wrong_unit','wrong_tenant','wrong_digest','wrong_line_parent','wrong_raw_row','missing_resolution','missing_edge','wrong_raw_header','orphan_resolution','duplicate_line_no','wrong_schema_digest'];
 if(!scenarios.includes(scenario))return state('incomplete','未知独立材料案例，不接收caller自传原件。');
 const o={bom:{owner:bomState?.owner,reader:true,author:true},route:{owner:routeState?.owner,reader:true,author:true},access:true,accessRevision:0};
 const before=baseObservation(o),base=bomSources(o.bom);
 if(before.state!=='readable'||!before.cohort||!base)return state('incomplete','先从实际规格、路线、BOM同父链取得当前受权且已收到的原件。');
 const tenant=before.tenantId,actor=readRouteMaterial(o.route).current.input.pureBusiness.actorId;
 const schemaId=uid(),schemaDigest=await contentHash(catalog.schemas.formalNested),stamp=new Date().toISOString().replace(/\.([0-9]{3})Z$/,'.$1000Z');
 const ids={A:uid(),B:uid(),C:uid(),D:uid()},items={A:base.pack.id,B:uid(),C:uid(),D:uid(),leaf:uid()},specIds={A:uid(),B:uid(),C:uid(),D:uid()};
 const policies={quantity:{id:uid(),algorithm:'extra_on_net',origin:'本新案例指定的数量政策参数（非企业批准）'},terminal:{id:uid(),allowedMaterialIds:[items.leaf],origin:'本新案例叶材料选择参数'},selection:{id:uid(),purpose:'synthetic_nested_material_selection',origin:'本新案例选择范围参数'},conversion:{id:uid(),fromUomId:base.piece.id,toUomId:base.piece.id,numerator:'1',denominator:'1',origin:'本新案例同单位换算参数'}};
 const materialSpecs=Object.fromEntries(Object.keys(ids).map(k=>[k,{id:specIds[k],materialItemId:items[k],tenantId:tenant,customerId:before.cohort.customerId,purpose:'synthetic_packaging_material',effectiveFrom:'2026-10-27',effectiveTo:null,requirements:{requireExactMaterialSpec:true},origin:'独立新建的材料规格原件；非客户实际接受、已发布规格或正式治理'}]));
 const nodes={},rawSources={bom_revision:[],bom_line:[],bom_component_resolution:[]};
 const audit={created_at:stamp,updated_at:stamp,row_version:'9007199254740993'};
 const specs={A:[['B','2.000000'],['C','3.000000']],B:[['D','4.000000']],C:[['D','5.000000']],D:[['leaf','1.000000']]};
 for(const key of ['D','B','C','A']){
  const header={id:ids[key],tenant_id:tenant,route_revision_id:uid(),revision_no:1,structure_kind:'fixed_nested',basis_quantity:'1.000000',basis_uom_id:base.piece.id,quantity_policy_revision_id:policies.quantity.id,content_schema_revision_id:schemaId};
  const lines=specs[key].map(([target,quantity],i)=>{
   const line={id:uid(),tenant_id:tenant,bom_revision_id:ids[key],line_no:i+1,route_step_id:uid(),material_item_id:items[target],fixed_qty:quantity,formula_revision_id:null,uom_id:base.piece.id,scrap_ratio:'0.000000'};
   const child=target!=='leaf';
   const resolution={id:uid(),tenant_id:tenant,bom_line_id:line.id,bom_revision_id:ids[key],resolution_kind:child?'fixed_child_bom':'terminal_input',child_bom_revision_id:child?ids[target]:null,child_content_digest:child?nodes[target].contentDigest:null,child_structure_kind:child?'fixed_nested':null,selection_policy_revision_id:child?policies.selection.id:null,conversion_policy_revision_id:child?policies.conversion.id:null,terminal_policy_revision_id:child?null:policies.terminal.id,material_spec_revision_id:child?specIds[target]:null,parent_structure_kind:'fixed_nested'};
   return {line,resolution};
  });
  const content={schemaVersion:'bom.content.nested.1',bomRevision:header,lines},digest=await contentHash(content);
  nodes[key]={bomRevisionId:ids[key],contentSchemaRevisionId:schemaId,contentSchemaDigest:schemaDigest,contentDigest:digest,content,output:{materialItemId:items[key],materialSpecRevisionId:specIds[key],uomId:base.piece.id,customerId:before.cohort.customerId},origin:'本案例合成原行的完整内容，不是正式MES已发布BOM'};
  rawSources.bom_revision.push({...header,...audit,status:'synthetic_material_original',content_digest:digest});
  for(const {line,resolution} of lines){rawSources.bom_line.push({...line,...audit,formula_program_revision_id:null,formula_program_digest:null,formula_binding_contract_code:null,formula_output_basis:null});rawSources.bom_component_resolution.push({...resolution,created_at:stamp,created_by:actor});}
 }
 // Each scenario is a new owner with fresh identities. These mutations occur
 // during construction of its own original, never on an archived positive case.
 const sourceReadState=scenario==='partial_source'?'incomplete':'complete_synthetic_sample';
 if(scenario==='fractional_basis'){nodes.B.content.bomRevision.basis_quantity='3.000000';nodes.C.content.bomRevision.basis_quantity='7.000000';}
 if(scenario==='wrong_material_spec')materialSpecs.B.customerId=uid();
 if(scenario==='wrong_unit')policies.conversion.fromUomId=uid();
 if(scenario==='wrong_tenant')nodes.B.content.bomRevision.tenant_id=uid();
 if(scenario==='duplicate_line_no')nodes.A.content.lines[1].line.line_no=1;
 if(scenario==='wrong_line_parent')nodes.B.content.lines[0].line.bom_revision_id=uid();
 if(scenario==='cycle'){
  const x=nodes.D.content.lines[0];x.line.material_item_id=items.A;
  Object.assign(x.resolution,{resolution_kind:'fixed_child_bom',child_bom_revision_id:ids.A,child_content_digest:nodes.A.contentDigest,child_structure_kind:'fixed_nested',selection_policy_revision_id:policies.selection.id,conversion_policy_revision_id:policies.conversion.id,terminal_policy_revision_id:null,material_spec_revision_id:specIds.A});
 }
 if(['missing_node','partial_source'].includes(scenario))delete nodes.D;
 for(const key of ['D','B','C','A']){
  const n=nodes[key];if(!n)continue;
  for(const {resolution:r} of n.content.lines){const child=Object.values(nodes).find(c=>c.bomRevisionId===r.child_bom_revision_id);if(child&&!(scenario==='cycle'&&key==='D'))r.child_content_digest=child.contentDigest;}
  n.contentDigest=await contentHash(n.content);
 }
 if(scenario==='wrong_digest'){
  nodes.B.contentDigest='0'.repeat(64);
  nodes.A.content.lines[0].resolution.child_content_digest=nodes.B.contentDigest;
  nodes.A.contentDigest=await contentHash(nodes.A.content);
 }
 rawSources.bom_revision=[];rawSources.bom_line=[];rawSources.bom_component_resolution=[];
 for(const n of Object.values(nodes)){
  rawSources.bom_revision.push({...n.content.bomRevision,...audit,status:'synthetic_material_original',content_digest:n.contentDigest});
  for(const {line,resolution} of n.content.lines){rawSources.bom_line.push({...line,...audit,formula_program_revision_id:null,formula_program_digest:null,formula_binding_contract_code:null,formula_output_basis:null});rawSources.bom_component_resolution.push({...resolution,created_at:stamp,created_by:actor});}
 }
 if(scenario==='wrong_raw_header')rawSources.bom_revision[0].route_revision_id=uid();
 if(scenario==='orphan_resolution')rawSources.bom_component_resolution.push({...rawSources.bom_component_resolution[0],id:uid(),bom_line_id:uid()});
 if(scenario==='wrong_raw_row')rawSources.bom_line[0].fixed_qty='999.000000';
 if(scenario==='missing_resolution')rawSources.bom_component_resolution.pop();
 let childEdges=Object.values(nodes).flatMap(n=>n.content.lines.filter(x=>x.resolution.resolution_kind==='fixed_child_bom').map(({line,resolution:r})=>({fromNodeKind:'registered',fromNodeId:n.bomRevisionId,toBomRevisionId:r.child_bom_revision_id,materialItemId:line.material_item_id,sourceLineKey:String(line.line_no),selectionPolicyRevisionId:r.selection_policy_revision_id,toContentDigest:r.child_content_digest,toContentSchemaRevisionId:schemaId,conversionPolicyRevisionId:r.conversion_policy_revision_id,sourceLineId:line.id})));
 if(scenario==='missing_edge')childEdges=childEdges.slice(1);
 const materials={scenario,sourceReadState,scope:'synthetic_local_material_originals_not_formal_publication',tenantId:tenant,cohort:before.cohort,nodes,rawSources,childEdges,materialSpecs,policies,schema:{id:schemaId,uri:catalog.schemas.formalNested.$id,schemaDigest,codec:'engineering-content-codec.1 + canonical-json-v1',origin:'原nested完整Schema本地镜像；本合成ID非运行签发'},
  proposedRootSelection:{materialItem:{id:base.pack.id,expectedVersion:base.pack.version},uom:{id:base.piece.id,expectedVersion:base.piece.version},componentResolution:{kind:'fixed_child_bom',childBomRevision:{id:ids.A,expectedVersion:rawSources.bom_revision.find(row=>row.id===ids.A).row_version},childContentDigest:nodes.A.contentDigest,selectionPolicyRevisionId:policies.selection.id,conversionPolicyRevisionId:policies.conversion.id,materialSpecRevisionId:specIds.A}},
  rootSelectionState:'proposed_only_not_saved_to_bom',formalGovernanceState:'incomplete',formalSourceRegistryState:'incomplete',effect:[]};
 if(scenario==='wrong_schema_digest')materials.schema.schemaDigest='f'.repeat(64);
 const after=baseObservation(o);if(stable(before)!==stable(after))return state('incomplete','取得子清单原件期间父稿、权限或来源变化；未建立材料案例。');
 o.materials=freeze(materials);o.base=freeze(before);const handle=Object.freeze({kind:'local_nested_material_reader'});owners.set(handle,o);return handle;
}
export function setNestedBomMaterialAccess(handle,allowed){const o=owners.get(handle);if(!o||typeof allowed!=='boolean')return false;o.access=allowed;o.accessRevision++;return true;}
function readableOwner(handle){
 const o=owners.get(handle);if(!o)return {error:state('owner_ended','没有本进程原材料拥有者，归档或clone不能恢复。')};
 if(!o.access)return {error:state('denied','本材料读取已撤销。')};
 const current=baseObservation(o);if(current.state!=='readable')return {error:state(current.state,'原BOM/路线或规格来源当前不可读取或未核原结果。')};
 if(current.bomRevision!==o.base.bomRevision||current.routeRevision!==o.base.routeRevision)return {error:state('parent_changed','父稿头已变化，固定原材料保留；新采用须另核，不能自动改绑。')};
 return {o,sourceObservation:current,accessRevision:o.accessRevision};
}
export function readNestedBomMaterialCase(handle){
 const access=readableOwner(handle);if(access.error)return access.error;
 return freeze(clone({state:'readable',accessRevision:access.accessRevision,sourceObservation:access.sourceObservation,materials:access.o.materials}));
}
export async function diagnoseNestedBomMaterials(handle,{maximumNodes=16,maximumEdges=32,maximumDepth=8}={}){
 // Metadata and graph-budget preflight use only private references. No full
 // material clone, content hash or quantity expansion occurs before this gate.
 const access=readableOwner(handle),limits={maximumNodes,maximumEdges,maximumDepth};
 const execution={hashedNodes:0,schemaHashes:0,expandedTerminalPaths:0};
 const unavailable=reason=>freeze({state:'incomplete',issues:[reason],counts:{uniqueNodes:null,childEdges:null,terminalPaths:null,maximumDepth:null},paths:[],materials:null,limits,execution:{...execution},canCompose:false,effects:[]});
 if(access.error)return unavailable(access.error.reason);
 const m=access.o.materials,nodes=Object.values(m.nodes),byId=new Map(nodes.map(n=>[n.bomRevisionId,n]));
 const graphChildEdgeCount=nodes.reduce((sum,n)=>sum+n.content.lines.filter(x=>x.resolution.resolution_kind==='fixed_child_bom').length,0);
 const knownCounts={uniqueNodes:nodes.length,childEdges:graphChildEdgeCount};
 const stopped=(reason,observedDepth=null)=>freeze({state:'incomplete',issues:[reason],completeness:'budget_limited',counts:{...knownCounts,terminalPaths:null,maximumDepth:null},observedDepthAtStop:observedDepth,paths:[],materials:null,limits,execution:{...execution},canCompose:false,effects:[]});
 if(![maximumNodes,maximumEdges,maximumDepth].every(n=>Number.isInteger(n)&&n>0)||maximumNodes>1000000||maximumEdges>1000000||maximumDepth>1000)return unavailable('读取预算须为准确合同界限内的正整数。');
 if(m.sourceReadState==='incomplete')return unavailable('来源提供者明确未读完整，不能把缺节点当零或已知业务失败。');
 if(nodes.length>maximumNodes||Math.max(graphChildEdgeCount,m.childEdges.length)>maximumEdges)return stopped('材料图超过节点或边预算；未复制全材料、未hash或计算路径。');
 let observedDepth=0,preflightProblem=null,cycle=false,missingNode=false;
 function preflight(id,path){
  if(preflightProblem)return;
  if(path.includes(id)){cycle=true;preflightProblem='当前路径内重复固定版本，存在环。';return;}
  const next=[...path,id];observedDepth=Math.max(observedDepth,next.length);
  if(next.length>maximumDepth){preflightProblem='图深度超过读取预算；路径总数仍未知。';return;}
  const node=byId.get(id);if(!node){missingNode=true;preflightProblem='固定子节点缺失。';return;}
  for(const {resolution:r} of node.content.lines)if(r.resolution_kind==='fixed_child_bom')preflight(r.child_bom_revision_id,next);
 }
 preflight(m.nodes.A.bomRevisionId,[]);
 if(preflightProblem&&!cycle&&!missingNode)return stopped(preflightProblem,observedDepth);
 const issues=preflightProblem?[preflightProblem]:[];
 const fresh=()=>{const next=readableOwner(handle);return !next.error&&next.accessRevision===access.accessRevision&&stable(next.sourceObservation)===stable(access.sourceObservation);};
 const matches=(raw,body)=>raw&&Object.entries(body).every(([k,v])=>stable(raw[k])===stable(v));
 const expectedLineCount=nodes.reduce((sum,n)=>sum+n.content.lines.length,0);
 if(m.rawSources.bom_revision.length!==nodes.length||m.rawSources.bom_line.length!==expectedLineCount||m.rawSources.bom_component_resolution.length!==expectedLineCount)issues.push('原头/行/解析全集有多取、少取或孤立行。');
 for(const rows of Object.values(m.rawSources))if(new Set(rows.map(x=>x.id)).size!==rows.length)issues.push('原物理行身份重复。');
 execution.schemaHashes=1;
 const actualSchemaDigest=await contentHash(catalog.schemas.formalNested);
 if(!fresh())return unavailable('核Schema等待期来源或读取代次变化。');
 if(m.schema.schemaDigest!==actualSchemaDigest||m.schema.uri!==catalog.schemas.formalNested.$id)issues.push('材料原Schema规范摘要或身份不一致。');
 for(const n of nodes){
  execution.hashedNodes++;
  if(await contentHash(n.content)!==n.contentDigest)issues.push('内容摘要不匹配。');
  if(!fresh())return unavailable('核材料等待期来源或读取代次变化。');
  const rawHeads=m.rawSources.bom_revision.filter(x=>x.id===n.bomRevisionId),raw=rawHeads[0];
  if(rawHeads.length!==1||!matches(raw,n.content.bomRevision))issues.push('原BOM业务头未与固定正文逐值一致。');
  if(n.content.schemaVersion!=='bom.content.nested.1'||n.contentSchemaRevisionId!==m.schema.id||n.content.bomRevision.content_schema_revision_id!==m.schema.id||n.contentSchemaDigest!==actualSchemaDigest)issues.push('子节点不是其原nested Schema身份及摘要。');
  if(new Set(n.content.lines.map(x=>x.line.line_no)).size!==n.content.lines.length||n.content.lines.some(x=>!Number.isInteger(x.line.line_no)||x.line.line_no<=0))issues.push('同父行号不符合161正数及唯一约束。');
  if(!raw||raw.content_digest!==n.contentDigest||n.content.bomRevision.tenant_id!==m.tenantId)issues.push('BOM头、摘要或租户不同父。');
  if(n.content.lines.length!==m.rawSources.bom_line.filter(x=>x.bom_revision_id===n.bomRevisionId).length)issues.push('正式形态行全集不完整。');
  for(const {line,resolution:r} of n.content.lines){
   const rawLines=m.rawSources.bom_line.filter(x=>x.id===line.id),rawResolutions=m.rawSources.bom_component_resolution.filter(x=>x.bom_line_id===line.id);
   if(rawLines.length!==1||rawResolutions.length!==1)issues.push('每条完整合成行必须唯一对应原行与解析。');
   if(!matches(rawLines[0],line)||!matches(rawResolutions[0],r))issues.push('原物理行与固定业务内容逐值不一致。');
   if(rawLines[0]&&['formula_program_revision_id','formula_program_digest','formula_binding_contract_code','formula_output_basis'].some(k=>rawLines[0][k]!==null))issues.push('本固定量案例程序字段必须明确NULL。');
   if(line.tenant_id!==m.tenantId||r.tenant_id!==m.tenantId)issues.push('行与解析租户不同父。');
   if(line.bom_revision_id!==n.bomRevisionId||r.bom_revision_id!==n.bomRevisionId||r.bom_line_id!==line.id)issues.push('行与解析不是同一父节点。');
   if(r.resolution_kind==='fixed_child_bom'){
    const child=byId.get(r.child_bom_revision_id),spec=Object.values(m.materialSpecs).find(s=>s.id===r.material_spec_revision_id);
    if(!child||child.contentDigest!==r.child_content_digest||child.output.materialItemId!==line.material_item_id||!spec||spec.materialItemId!==line.material_item_id||spec.customerId!==m.cohort.customerId||spec.tenantId!==m.tenantId||child?.output.uomId!==line.uom_id||m.policies.conversion.fromUomId!==line.uom_id||m.policies.conversion.toUomId!==child?.output.uomId)issues.push('固定子节点、材料规格或客户用途不匹配。');
   }
  }
 }
 const expectedEdges=nodes.flatMap(n=>n.content.lines.filter(x=>x.resolution.resolution_kind==='fixed_child_bom').map(({line,resolution:r})=>({fromNodeKind:'registered',fromNodeId:n.bomRevisionId,toBomRevisionId:r.child_bom_revision_id,materialItemId:line.material_item_id,sourceLineKey:String(line.line_no),selectionPolicyRevisionId:r.selection_policy_revision_id,toContentDigest:r.child_content_digest,toContentSchemaRevisionId:m.schema.id,conversionPolicyRevisionId:r.conversion_policy_revision_id,sourceLineId:line.id})));
 const edgeSort=xs=>xs.map(stable).sort();
 if(stable(edgeSort(expectedEdges))!==stable(edgeSort(m.childEdges)))issues.push('全部固定子边未与实际父行/子节点/摘要/Schema逐项一致。');
 if(issues.length)return freeze({state:'failed',issues,counts:{...knownCounts,terminalPaths:null,maximumDepth:null},paths:[],materials:null,limits,execution:{...execution},formalGovernanceState:'incomplete',canCompose:false,effects:[]});
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const rational=(n,d=1n)=>{const g=gcd(n<0n?-n:n,d);return {n:n/g,d:d/g};};
 const multiply=(q,n,d)=>rational(q.n*n,q.d*d);
 const decimalInt=x=>BigInt(x.replace('.',''));
 const paths=[];
 function walk(id,path,quantity){
  const next=[...path,id],node=byId.get(id);
  for(const {line,resolution:r} of node.content.lines){const q=multiply(quantity,decimalInt(line.fixed_qty),decimalInt(node.content.bomRevision.basis_quantity));if(r.resolution_kind==='fixed_child_bom')walk(r.child_bom_revision_id,next,q);else{execution.expandedTerminalPaths++;paths.push({nodes:next,lineId:line.id,materialItemId:line.material_item_id,quantityPerOneRoot:q.d===1n?q.n.toString():q.n+'/'+q.d,exactQuantity:{numerator:q.n.toString(),denominator:q.d.toString()},uomId:line.uom_id});}}
 }
 walk(m.nodes.A.bomRevisionId,[],rational(1n));
 if(!fresh())return unavailable('核材料等待期来源或读取代次变化。');
 return freeze(clone({state:'local_materials_complete',issues,completeness:'local_materials_complete',counts:{...knownCounts,terminalPaths:paths.length,maximumDepth:observedDepth},paths,materials:m,limits,execution,observation:{accessRevision:access.accessRevision,sourceObservation:access.sourceObservation},rootSelectionState:m.rootSelectionState,formalGovernanceState:'incomplete',canCompose:false,effects:[]}));
}

export function observeNestedBomMaterialAccess(handle){
 const a=readableOwner(handle);if(a.error)return freeze({state:a.error.state,reason:a.error.reason,observationKey:null});
 return freeze(clone({state:'readable',observationKey:stable({accessRevision:a.accessRevision,sourceObservation:a.sourceObservation})}));
}
const diagnosticSessions=new WeakMap();
const sameInput=(s,o)=>s?.inputRevision===o.inputRevision&&stable(s.limits)===stable(o.limits);
const diagnosticError=(s,error)=>({...s,error});
export function initialNestedDiagnosticSession(sourceHandle){
 const access=observeNestedBomMaterialAccess(sourceHandle);if(access.state!=='readable')return {error:access.reason||'材料当前不可读。'};
 const ownerToken=Object.freeze({kind:'local_nested_diagnostic_session'}),limits={maximumNodes:'16',maximumEdges:'32',maximumDepth:'8'};
 diagnosticSessions.set(ownerToken,{sourceHandle,limits:freeze(clone(limits)),inputRevision:0,activeRun:0,running:false,latest:null,lastError:''});
 return {ownerToken,limits,inputRevision:0,error:''};
}
export function updateNestedDiagnosticInput(s,patch){
 const o=diagnosticSessions.get(s?.ownerToken);if(!o)return diagnosticError(s,'诊断会话已结束，旧缓存不能恢复。');
 const access=observeNestedBomMaterialAccess(o.sourceHandle);if(access.state!=='readable')return diagnosticError(s,'当前不可读材料，不能修改准备输入。');
 if(!sameInput(s,o))return diagnosticError(s,'当前输入已被后继准备替代。');
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||Object.keys(patch).some(k=>!['maximumNodes','maximumEdges','maximumDepth'].includes(k)||typeof patch[k]!=='string'))return diagnosticError(s,'只接收明确的预算原文本，不改拥有者或来源。');
 const next={...o.limits,...patch};if(stable(next)===stable(o.limits))return s;
 o.limits=freeze(next);o.inputRevision++;o.activeRun++;o.running=false;o.latest=null;o.lastError='';
 return {ownerToken:s.ownerToken,limits:clone(next),inputRevision:o.inputRevision,error:''};
}
export async function runNestedDiagnostic(s){
 const o=diagnosticSessions.get(s?.ownerToken);if(!o)return diagnosticError(s,'诊断原会话已结束。');
 if(!sameInput(s,o))return diagnosticError(s,'旧准备代次不能运行当前诊断。');
 const access=observeNestedBomMaterialAccess(o.sourceHandle);if(access.state!=='readable')return diagnosticError(s,'当前材料读取受限。');
 const caps={maximumNodes:1000000n,maximumEdges:1000000n,maximumDepth:1000n},limits={};
 for(const [k,v] of Object.entries(o.limits)){
  if(!/^[1-9][0-9]*$/.test(v)||v.length>7||BigInt(v)>caps[k]){o.latest=null;o.lastError='预算须为准确范围内的正整数字符串，空白不是0。';return diagnosticError(s,o.lastError);}limits[k]=Number(v);
 }
 const revision=o.inputRevision,run=++o.activeRun,frame=stable(o.limits);o.running=true;o.latest=null;o.lastError='';
 try{
  const result=await diagnoseNestedBomMaterials(o.sourceHandle,limits),after=observeNestedBomMaterialAccess(o.sourceHandle);
  if(!sameInput(s,o)||run!==o.activeRun||revision!==o.inputRevision||frame!==stable(o.limits)||after.state!=='readable'||after.observationKey!==access.observationKey)return diagnosticError(s,'等待期间输入、来源或读权变化，本结果未采纳。');
  o.latest=freeze({result,inputRevision:revision,observationKey:access.observationKey});
  return {ownerToken:s.ownerToken,limits:clone(o.limits),inputRevision:o.inputRevision,error:''};
 }finally{if(run===o.activeRun)o.running=false;}
}
export function readNestedDiagnosticSession(s){
 const o=diagnosticSessions.get(s?.ownerToken);if(!o)return freeze({phase:'owner_ended',result:null,error:'没有原诊断拥有者。'});
 const access=observeNestedBomMaterialAccess(o.sourceHandle);
 if(access.state!=='readable'){o.latest=null;o.activeRun++;o.running=false;return freeze({phase:access.state,result:null,error:access.reason||'当前材料不可读。'});}
 if(!sameInput(s,o))return freeze({phase:'stale_input',result:null,error:'旧输入不替换当前诊断。'});
 if(o.latest&&(o.latest.inputRevision!==o.inputRevision||o.latest.observationKey!==access.observationKey))o.latest=null;
 return freeze(clone({phase:o.running?'checking':o.latest?'ready':'needs_check',limits:o.limits,inputRevision:o.inputRevision,result:o.latest?.result||null,error:o.lastError}));
}

// Historical originals are readable with today's source rights even when a new
// parent revision exists. This is separate from current diagnostic/adoption.
export function readNestedFixedOriginal(handle){
 const o=owners.get(handle);if(!o)return state('owner_ended','原材料拥有者已结束，不能从归档重建。');
 if(!o.access)return state('denied','本材料读取已撤销。');
 const bom=readBomMaterial(o.bom,{revisionId:o.base.bomRevision}),route=readRouteMaterial(o.route,{revisionId:o.base.routeRevision});
 if(bom.state==='denied'||route.state==='denied')return state('denied','当前父稿或规格/路线源读权不足，固定原文也不显示。');
 if(bom.state==='owner_ended'||route.state==='owner_ended')return state('owner_ended','父稿原拥有者已结束，不能借旧材料重建。');
 if(!bom.fixed||!route.fixed)return state('incomplete','原固定父稿尚不可读；不按当前头补签。');
 const current=baseObservation(o),currentEligible=current.state==='readable'&&current.bomRevision===o.base.bomRevision&&current.routeRevision===o.base.routeRevision;
 return freeze(clone({state:'fixed_received',currentState:currentEligible?'same_current_parent':'current_parent_changed_or_pending',baseBom:{id:bom.fixed.head.id,version:bom.fixed.head.version,revision:bom.fixed.head.revision},baseRoute:{id:route.fixed.head.id,version:route.fixed.head.version,revision:route.fixed.head.revision},materials:o.materials,sameCurrentParent:currentEligible,currentDiagnosticRequired:true,currentAdoptionEligible:false,canCompose:false,effects:[]}));
}

// A current diagnostic and its material must belong to the same private session.
// This read supplies a separate new root-draft owner; it never writes the base BOM.
export function readNestedRootPreparation(handle,diagnostic){
 const session=diagnosticSessions.get(diagnostic?.ownerToken);
 if(!session||session.sourceHandle!==handle)return state('incomplete','诊断与材料不是同一个原拥有者，不能借另一份通过结果选根用料。');
 const view=readNestedDiagnosticSession(diagnostic),access=readableOwner(handle);
 if(access.error)return access.error;
 if(view.phase!=='ready'||view.result?.state!=='local_materials_complete')return state('incomplete','先按本材料当前准备代次核完整；历史固定读取不授保存资格。');
 const selected=access.o.materials.proposedRootSelection.componentResolution.childBomRevision,raw=access.o.materials.rawSources.bom_revision.filter(row=>row.id===selected.id);
 if(raw.length!==1||selected.expectedVersion!==raw[0].row_version)return state('failed','固定子版本的业务CAS须与其真实原行row_version一致，不能用revision_no代替。');
 const o=access.o,bom=readBomMaterial(o.bom),route=readRouteMaterial(o.route),sources=bomSources(o.bom);
 if(!bom.current||!route.current||!sources)return state('incomplete','当前父稿原件尚不可取得。');
 return freeze(clone({state:'ready',observationKey:stable({source:observeNestedBomMaterialAccess(handle).observationKey,inputRevision:session.inputRevision,limits:session.limits}),baseBomOwner:o.bom.owner,baseBom:bom.current.head,routeOwner:route.owner,route:route.current.head,tenantId:route.tenantId,actorId:route.current.input.pureBusiness.actorId,sources,materials:o.materials,paths:view.result.paths,formalGovernanceState:'incomplete',canCompose:false}));
}
