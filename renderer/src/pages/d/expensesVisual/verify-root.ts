// @ts-nocheck — 视觉稿移植（九十三节）
import assert from 'node:assert/strict';
import {initial,execute,lifecycleApproval,amount} from './expenseModel.js';
let s=initial(),e=s.expenses.find(x=>x.id==='EX-ACTIVE');const claims=structuredClone(e.claims);
const op=(command,x)=>({command,id:x.id,version:x.version,controlVersion:x.controlVersion,reason:'independent finite case'});
assert.match(execute(s,op('expense.reverseApproved',e)).error,/六类真实占用/);
let r=execute(s,op('expense.restrict',e));assert.ok(r.state);s=r.state;e=s.expenses.find(x=>x.id===e.id);assert.deepEqual(e.claims,claims);assert.equal(e.version,'12');assert.equal(e.controlVersion,'9');
r=execute(s,op('expense.restoreApproved',e));assert.ok(r.state);s=r.state;e=s.expenses.find(x=>x.id===e.id);assert.deepEqual(e.claims,claims);assert.equal(e.version,'13');assert.equal(e.controlVersion,'10');assert.equal(lifecycleApproval(e,'expense.restrict'),null);
for(const id of ['DRAFT-READY','DRAFT-EXT-READY','DRAFT-EMP-READY']){s=initial();const d=s.drafts.find(x=>x.id===id);const p={command:'expense.approvePost',id,version:d.version,digest:d.digest,reason:'approved exact revision'};r=execute(s,p);assert.ok(r.state);assert.equal(r.receipt.result.lineMappings.length,id==='DRAFT-READY'?1:2);assert.match(execute(r.state,p).error,/已物化/);}
s=initial();let x=execute(s,{command:'interest.calculateDaily',reason:'positive complete days',input:s.interest});assert.equal(x.receipt.result.rawTotal,'2.3000000000');s=x.state;x=execute(s,{command:'interest.calculateDaily',reason:'other customer credit balance',input:{...s.interest,source:'negative'}});assert.equal(x.receipt.result.rawTotal,'-0.3000000000');assert.equal(x.receipt.result.supersedesRunId,null);assert.equal(amount('9999999999999999.9999'),99999999999999999999n);assert.equal(amount('1.00001'),null);
console.log('FIN07 finite root: exact approvals, six claims, unique three-nature post, independent signed interest and money precision passed');
