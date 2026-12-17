// @ts-nocheck — 视觉稿移植
import catalog from './nestedSourceContractCatalog.json' with {type:'json'};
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
export async function createNestedBomMaterialCase(bomState,routeState){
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
 const childEdges=Object.values(nodes).flatMap(n=>n.content.lines.filter(x=>x.resolution.resolution_kind==='fixed_child_bom').map(({line,resolution:r})=>({fromNodeKind:'registered',fromNodeId:n.bomRevisionId,toBomRevisionId:r.child_bom_revision_id,materialItemId:line.material_item_id,sourceLineKey:String(line.line_no),selectionPolicyRevisionId:r.selection_policy_revision_id,toContentDigest:r.child_content_digest,toContentSchemaRevisionId:schemaId,conversionPolicyRevisionId:r.conversion_policy_revision_id,sourceLineId:line.id})));
 const materials={scope:'synthetic_local_material_originals_not_formal_publication',tenantId:tenant,cohort:before.cohort,nodes,rawSources,childEdges,materialSpecs,policies,schema:{id:schemaId,uri:catalog.schemas.formalNested.$id,schemaDigest,codec:'engineering-content-codec.1 + canonical-json-v1',origin:'原nested完整Schema本地镜像；本合成ID非运行签发'},
  proposedRootSelection:{materialItem:{id:base.pack.id,expectedVersion:base.pack.version},uom:{id:base.piece.id,expectedVersion:base.piece.version},componentResolution:{kind:'fixed_child_bom',childBomRevision:{id:ids.A,expectedVersion:'1'},childContentDigest:nodes.A.contentDigest,selectionPolicyRevisionId:policies.selection.id,conversionPolicyRevisionId:policies.conversion.id,materialSpecRevisionId:specIds.A}},
  rootSelectionState:'proposed_only_not_saved_to_bom',formalGovernanceState:'incomplete',formalSourceRegistryState:'incomplete',effect:[]};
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
 const execution={hashedNodes:0,expandedTerminalPaths:0};
 const unavailable=reason=>freeze({state:'incomplete',issues:[reason],counts:{uniqueNodes:null,childEdges:null,terminalPaths:null,maximumDepth:null},paths:[],materials:null,limits,execution:{...execution},canCompose:false,effects:[]});
 if(access.error)return unavailable(access.error.reason);
 const m=access.o.materials,nodes=Object.values(m.nodes),byId=new Map(nodes.map(n=>[n.bomRevisionId,n]));
 const knownCounts={uniqueNodes:nodes.length,childEdges:m.childEdges.length};
 const stopped=(reason,observedDepth=null)=>freeze({state:'incomplete',issues:[reason],completeness:'budget_limited',counts:{...knownCounts,terminalPaths:null,maximumDepth:null},observedDepthAtStop:observedDepth,paths:[],materials:null,limits,execution:{...execution},canCompose:false,effects:[]});
 if(![maximumNodes,maximumEdges,maximumDepth].every(n=>Number.isInteger(n)&&n>0)||maximumNodes>1000000||maximumEdges>1000000||maximumDepth>1000)return unavailable('读取预算须为准确合同界限内的正整数。');
 if(nodes.length>maximumNodes||m.childEdges.length>maximumEdges)return stopped('材料图超过节点或边预算；未复制全材料、未hash或计算路径。');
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
 for(const n of nodes){
  execution.hashedNodes++;
  if(await contentHash(n.content)!==n.contentDigest)issues.push('内容摘要不匹配。');
  if(!fresh())return unavailable('核材料等待期来源或读取代次变化。');
  const raw=m.rawSources.bom_revision.find(x=>x.id===n.bomRevisionId);
  if(!raw||raw.content_digest!==n.contentDigest||n.content.bomRevision.tenant_id!==m.tenantId)issues.push('BOM头、摘要或租户不同父。');
  if(n.content.lines.length!==m.rawSources.bom_line.filter(x=>x.bom_revision_id===n.bomRevisionId).length)issues.push('正式形态行全集不完整。');
  for(const {line,resolution:r} of n.content.lines){
   if(line.bom_revision_id!==n.bomRevisionId||r.bom_revision_id!==n.bomRevisionId||r.bom_line_id!==line.id)issues.push('行与解析不是同一父节点。');
   if(r.resolution_kind==='fixed_child_bom'){
    const child=byId.get(r.child_bom_revision_id),spec=Object.values(m.materialSpecs).find(s=>s.id===r.material_spec_revision_id);
    if(!child||child.contentDigest!==r.child_content_digest||child.output.materialItemId!==line.material_item_id||!spec||spec.materialItemId!==line.material_item_id||spec.customerId!==m.cohort.customerId)issues.push('固定子节点、材料规格或客户用途不匹配。');
   }
  }
 }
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
