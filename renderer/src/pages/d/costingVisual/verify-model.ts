// @ts-nocheck — 视觉稿移植（九十三节）
import assert from 'node:assert/strict';
import {initial,headSummary,publicationFor,externalHeadFixture,applyPurpose,decimal} from './costModel.js';

const s=initial();
assert.equal(headSummary(s.headRecord).kind,'empty');
const first=publicationFor(s,{id:'CALC-1',result:'RESULT-1',digest:'DIGEST-2026-1'}).record;
assert.equal(first.previous,null);
assert.equal(first.scopeVersion,'1');
assert.ok(publicationFor({...s,headKnown:false},{id:'CALC-2'}).error);
const external=externalHeadFixture(1,first);
const next=publicationFor({...s,headRecord:external},{id:'CALC-2',result:'RESULT-2',digest:'DIGEST-2026-2'}).record;
assert.equal(next.previous,external.id);
assert.equal(next.scopeVersion,'102');
assert.equal(external.scopeVersion,'101');

let p=s.purpose;
const intent={...p,from:'A',to:'B',quantity:'60',mode:'reassign'};
p=applyPurpose(p,intent).purpose;
p=applyPurpose(p,{...intent,from:'B',to:'C',quantity:'40'}).purpose;
assert.ok(applyPurpose(p,{...intent,mode:'reverse',original:'USE-2026-1',quantity:'30'}).error);
p=applyPurpose(p,{...intent,mode:'reverse',original:'USE-2026-1',quantity:'20'}).purpose;
assert.deepEqual(p.balances,{A:'60.000000',B:'0.000000',C:'40.000000'});
assert.equal(p.events[0].quantity,'60');
assert.equal(p.events[2].original,'USE-2026-1');
assert.ok(applyPurpose(p,{...intent,mode:'reverse',original:'USE-2026-1',quantity:'41'}).error);
assert.equal(decimal('99999999999999.999999'),99999999999999999999n);
assert.equal(decimal('1e3'),null);
console.log(JSON.stringify({result:'pass',checks:['empty is not version zero','missing head blocks publication','external publication remains the predecessor','scope advances without mutating original head','original-event and current-holder budgets both bind reversal','purpose shares conserve quantity and preserve history','six-place quantities avoid Number precision loss']}));
