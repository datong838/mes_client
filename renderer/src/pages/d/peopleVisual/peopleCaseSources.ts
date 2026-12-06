// @ts-nocheck — 视觉稿移植（九十节）
// Read-only bridge to live local private case owners; no archive replay, new source IDs or business writes.
import * as assignment from './assignmentCase';
import * as renewal from './renewalCase';
import * as qualification from './qualificationCase';
import * as membership from './membershipCase';
import * as employee from './employeeArchiveCase';
import * as organization from './organizationCase';
const sources=new Map(),listeners=new Set();let revision=0;
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
export const sourceSlots=Object.freeze([
 ['assignment:existing','已有任职原包','existing'],['assignment:bootstrap','首次任职原包','bootstrap'],['renewal:chain','连续续签原包','renewal'],['renewal:boundary64','长号续签原包','renewal64'],['qualification:daily','资格日窗原包','qualification'],['membership:team','资源成员原包','membership'],['employee:new','新员工档案原包','employee'],['employee:amend','原员工归口原包','employeeAmend'],['organization:departmentNew','新部门原包','organization'],['organization:departmentAmend','原根部门原包','organization'],['organization:teamNew','新行政班组原包','organization'],['organization:teamAmend','原行政班组原包','organization']
].map(([slot,label,view])=>Object.freeze({slot,label,view})));
const adapters={assignment:assignment.assignmentCurrent,renewal:renewal.renewalCurrent,qualification:qualification.qualificationCurrent,membership:membership.membershipCurrent,employee:employee.employeeArchiveCurrent,organization:organization.organizationCurrent};
export function registerPeopleCase(kind,profile,s){const slot=kind+':'+profile;if(!sourceSlots.some(x=>x.slot===slot)||!adapters[kind])throw Error('当前来源槽不在准确范围');if(sources.get(slot)?.sourceReference===s)return;const captured=freeze(structuredClone(s));sources.set(slot,{kind,profile,s:captured,sourceReference:s});revision++;for(const f of listeners)f();}
export const subscribePeopleCases=f=>{listeners.add(f);return()=>listeners.delete(f);};
export const peopleCasesRevision=()=>revision;
export function takePeopleCase(slot){const record=sources.get(slot);if(!record)return Object.freeze({status:'unobserved',slot});const {kind,profile,s}=record;try{const current=adapters[kind](s);return Object.freeze({status:'observed',slot,kind,profile,caseId:s.caseId,modelVersion:s.modelVersion,generation:s.generation,sourceReadViewId:s.sourceReadViewId,headStamp:employee.canonical(s),current,employee:s.employee??null,permissions:{...s.permissions},attempts:s.attempts.map(a=>structuredClone(a))});}catch(e){return Object.freeze({status:'unavailable',slot,reason:'本案例当前私有头、读取权或在线条件不可用'});}}

// Narrow archive basis for the exact assignment intake. No evidence, payroll or other employee rows.
export function takeAssignmentArchiveBasis(slot,employeeRef){
 const x=takePeopleCase(slot),record=sources.get(slot);
 if(x.status!=='observed'||x.kind!=='employee'||x.current.kind!=='known')throw Error('员工当前档案来源不可读');
 const employee=x.current.employees.find(e=>e.id===employeeRef.id&&e.row_version===employeeRef.expectedVersion);
 if(!employee||employee.tenant_id!==record.s.tenantId)throw Error('员工引用与原档案当前版本不符');
 const department=record.s.departments.find(d=>d.id===employee.department_id&&d.tenant_id===employee.tenant_id);
 if(!department||department.status!=='active')throw Error('原归口部门当前缺行或停用');
 return freeze(structuredClone({caseId:x.caseId,headStamp:x.headStamp,tenantId:record.s.tenantId,employee,department,archiveDoesNotProveAssignmentAbsence:true}));
}
