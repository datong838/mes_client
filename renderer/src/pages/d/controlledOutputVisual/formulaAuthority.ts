// @ts-nocheck — 视觉稿移植（九十一节）
import {canonical} from './approvalBindings';
import {formulaSnapshot} from './formulaBindings';
import {identities} from './identities';
import {NOW} from './coreFixtures';
// Local prototype authority only: issued by successful commands, never prepare().
// The maps are deliberately separate from editable session data. They are not a signature/IAM service.
const clone=x=>structuredClone(x),same=(a,b)=>canonical(a)===canonical(b);
function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
let serial=0;const reports=new Map(),submissions=new Map();
export const newAuthoritySession=()=>`LOCAL-FORMULA-SESSION-${++serial}`;
export const governance=freeze({id:'GOVERNANCE-FIXED-OPS-1',version:'2',state:'validated',adoption:'OPS-EXPLICIT-ADOPTION-2',workflowCode:'OPS-FORMULA-TWO-INDEPENDENT',workflowVersion:'2',required:[{role:'OPS-FORMULA-TECHNICAL-REVIEW',actor:'reviewer1'},{role:'OPS-FORMULA-BUSINESS-REVIEW',actor:'reviewer2'}],publishCommandRevisionId:'FORMULA-PUBLISH-NATIVE489-904c9b00',parser:'OPS-PARSER-MES-FORMULA-2',semanticSchema:'formula.content.3',mapping:'OPS_REGISTERED_QUANTITY',scope:'OPS-KG-QUANTITY-ONLY',dependency:'OPS-UNIT-SOURCE-ADOPTION-DEPENDENCY-7',from:'2026-10-26T08:00:00+08:00',until:'2026-10-26T18:00:00+08:00'});
export const currentGovernance=m=>same(m.governance,governance)&&Date.parse(NOW)>=Date.parse(governance.from)&&Date.parse(NOW)<Date.parse(governance.until);
const reportKey=(m,id)=>`${m.authoritySession}|${id}`;
export const reportCommit=(m,r)=>()=>{const k=reportKey(m,r.id),old=reports.get(k);if(old&&!same(old,r))throw Error('本地原报告同ID异文');reports.set(k,freeze(clone(r)));};
export const issuedReport=(m,id)=>{const r=reports.get(reportKey(m,id));return !!r&&same(r,m.reports[id]);};
const key=(m,f)=>`${m.authoritySession}|${f.submission}`;
export function submissionCommit(m,f,operation){const saved=freeze({snapshot:formulaSnapshot(f),reports:{compile:clone(m.reports[f.compile]),simulation:clone(m.reports[f.simulation])},governance:clone(governance),receipts:[],last:null});return ()=>{const k=key(m,f),old=submissions.get(k);if(old){if(!same(old.snapshot,saved.snapshot)&&old.last?.operation!==operation)throw Error('原提交身份冲突');return;}submissions.set(k,saved);};}
export function matchesSubmission(m,f,operation){const saved=submissions.get(key(m,f));if(!saved||!currentGovernance(m))return false;const snapshot=formulaSnapshot(f),receipts=m.reviewReceipts.filter(x=>x.submission===f.submission),ok=same(saved.snapshot,snapshot)&&same(saved.receipts,receipts)||(saved.last?.operation===operation&&same(saved.last.before,snapshot)&&same(saved.last.receipts,receipts));return ok&&same(saved.reports.compile,m.reports[f.compile])&&same(saved.reports.simulation,m.reports[f.simulation])&&same(saved.governance,m.governance);}
export function advanceSubmission(m,before,after,operation){return ()=>{const k=key(m,before),old=submissions.get(k);if(old?.last?.operation===operation)return;if(!old||!same(old.snapshot,formulaSnapshot(before)))throw Error('提交原件已被另一实际决定推进');submissions.set(k,freeze({...clone(old),snapshot:formulaSnapshot(after),receipts:clone(m.reviewReceipts.filter(x=>x.submission===after.submission)),last:{operation,before:formulaSnapshot(before),receipts:clone(old.receipts)}}));};}
export const assignedFormula=(m,f,actor)=>{if(!f||!governance.required.some(r=>r.actor===actor))return false;if(f.id==='FORMULA-REVIEW')return true;const saved=submissions.get(key(m,f));return !!saved&&same(saved.snapshot,formulaSnapshot(f))&&saved.snapshot.steps[actor]?.assigned===actor;};
export function publishContract(f){return {identity:identities['formula.publishApproved'],publishCommandRevisionId:governance.publishCommandRevisionId,formulaRevisionId:f.id,formulaContentDigest:f.contentDigest,program:clone(f.program),compileRunId:f.compile,simulationRunId:f.simulation,governance:clone(governance),target:f.id,scope:governance.scope};}
