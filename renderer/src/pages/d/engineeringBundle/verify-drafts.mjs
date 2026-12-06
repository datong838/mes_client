import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initialDrafts,saveDraft,validateDraft,routePayload,bomPayload,stable,step} from './draftModel.js';
let s=initialDrafts();
assert.match(validateDraft(s,'route'),/先核对/);
s.read=true;s=await saveDraft(s,'route');assert.equal(s.route.version,'1');assert.equal(s.routeHistory[0].result.state,'draft');
const original=structuredClone(s.routeHistory[0]),originalId=s.route.id;
assert.equal(s.route.digest,createHash('sha256').update(stable(routePayload(s))).digest('hex'));
s.steps[0].minutes='35';s.read=true;s=await saveDraft(s,'route',true);assert.equal(s.route.id,originalId);assert.equal(s.route.version,'2');assert.deepEqual(s.routeHistory[0],original);assert.equal(s.routeHistory[1].business.payload.draft.expectedVersion,'1');
// Saved route is the actual source, not an unsaved change or a guessed future reference.
s.steps[1].minutes='45';s.read=true;assert.match(validateDraft(s,'bom'),/尚未保存/);s=await saveDraft(s,'route',true);s.read=true;s=await saveDraft(s,'bom');assert.equal(s.bom.version,'1');assert.equal(s.bom.content.routeDraft.expectedVersion,'3');
const bomOld=structuredClone(s.bomHistory[0]);s.lines[0].kind='formula';s.read=true;s=await saveDraft(s,'bom',true);const line=s.bom.content.lines[0];assert.equal('fixedQuantity'in line,false);assert.equal(line.formulaBindingContractCode,'formula.binding.2');assert.equal(line.formulaOutputBasis,'per_basis');assert.deepEqual(s.bomHistory[0],bomOld);
s.lines[0].kind='fixed';s.lines[0].quantity='0';s.read=true;assert.match(validateDraft(s,'bom',true),/大于0/);s.lines[0].quantity='2.000001';assert.equal(validateDraft(s,'bom',true),'');s=await saveDraft(s,'bom',true);assert.equal('formulaProgram'in s.bom.content.lines[0],false);
for(const mutate of [x=>x.steps[0].predecessors=['S2'],x=>x.steps[0].predecessors=['MISSING'],x=>x.steps[1].key='S1',x=>x.steps[0].minutes='1.0000001',x=>x.steps[0].yield='1.000001',x=>x.steps[0].temperature='480\n',x=>x.steps[0].instruction='',x=>x.steps[0].inspection='false',x=>x.steps[0].subcontract=true,x=>x.steps[0].subcontract='false']){const x=initialDrafts();x.read=true;mutate(x);assert.notEqual(validateDraft(x,'route'),'');}
const parallel=initialDrafts();parallel.steps[1].predecessors=[];parallel.steps.push(step('S3','aging',['S1','S2']));parallel.read=true;assert.equal(validateDraft(parallel,'route'),'');parallel.steps[0].inspection=false;assert.equal(routePayload(parallel).steps[0].parameters[2].booleanValue,false);
for(const [key,value] of [['access','denied'],['source','changed'],['businessDate','2026-02-30'],['businessDate','2026-99-99']]){const x=initialDrafts();x.read=true;x[key]=value;assert.ok(validateDraft(x,'route'));assert.equal((await saveDraft(x,'route')).route,null);}
for(const kind of ['route','bom']){const x=structuredClone(s);x.read=true;x[kind+'Head']='99';assert.match(validateDraft(x,kind,true),/已变化/);assert.equal((await saveDraft(x,kind,true))[kind].version,s[kind].version);}
const spec=initialDrafts();spec.read=true;spec.specKind='draft';assert.equal('specRevision'in routePayload(spec),false);assert.equal(routePayload(spec).specDraft.expectedVersion,'2');
const child=structuredClone(s);child.read=true;child.lines[0]={...child.lines[0],material:'packaging',kind:'fixed',quantity:'1',component:'fixed_child_bom'};assert.equal(validateDraft(child,'bom',true),'');assert.equal(bomPayload(child).lines[0].componentResolution.childBomRevision.expectedVersion,'3');child.lines[0].step='REMOVED';assert.match(validateDraft(child,'bom',true),/对应/);
assert.equal('approvalRef'in s.bomHistory.at(-1).result,false);assert.equal('publishedRevisionId'in s.routeHistory.at(-1).result,false);
console.log('ENG02 four draft actions: saved revision history, exact route reference, graph cycle/orphan/parallel, typed parameter false, fixed/formula separation, positive domain guard, stale/revoked/calendar boundaries passed. Not full Schema/service/engineering bundle acceptance.');
