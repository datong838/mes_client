// @ts-nocheck — 视觉稿移植（八十五节）
// Synthetic task facts. No command transport, database writes or machine calls.
export const routes={staged_use:'从已受领材料实际耗用',direct_issue:'本次直接出库并耗用',direct_remainder:'沿原直接锚再用现场余料'};
export const measurements={staged_use:{use:'80',output:'80'},direct_issue:{use:'80',output:'80'},direct_remainder:{use:'20',output:'20'}};
export const identities={manual:{code:'production.submitReport',av:'AV458-04958a5fa6ab501159ca'},automated:{code:'production.submitAutomatedReport',av:'AV458-fd5555dad9fe3ec767ab'}};
export const qty=v=>/^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(v)?BigInt(v.split('.')[0])*1000000n+BigInt((v.split('.')[1]||'').padEnd(6,'0')):null;
export function show(v){const s=v<0n?'-':'',n=v<0n?-v:v;return s+String(n/1000000n)+(n%1000000n?'.'+String(n%1000000n).padStart(6,'0').replace(/0+$/,''):'');}
const task=route=>({route,warehouse:route==='staged_use'?'500':route==='direct_issue'?'200':'100',holding:route==='staged_use'?'100':null,residual:route==='direct_remainder'?'40':null,nativeUsed:route==='direct_remainder'?'60':'0',pendingOutput:'0',report:null,history:[],form:{output:route==='direct_remainder'?'20':'80',use:route==='direct_remainder'?'20':'80',minutes:'60',allocated:'60',occurred:'2026-10-26T10:00',reason:'依据原执行、实际测量与真实受领来源登记本次生产事实。'},read:false,error:'',pending:null});
export const initial=()=>({selected:'staged_use',inputMode:'manual',sourceState:'ready',cases:Object.fromEntries(Object.keys(routes).map(k=>[k,task(k)])),panel:null});
export const current=s=>s.cases[s.selected];
export function validTime(v){const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);if(!m)return false;const[y,mo,d,h,mi]=m.slice(1).map(Number);return y>=1&&mo>=1&&mo<=12&&d>=1&&d<=new Date(Date.UTC(y,mo,0)).getUTCDate()&&h<24&&mi<60;}
export function validate(s){const c=current(s),f=c.form,u=qty(f.use),o=qty(f.output),errors=[];
 if(c.report)errors.push('本真实发生已有原结果；改人工/自动入口或另一个键都不能再记一次。');
 if(c.pending)errors.push('原尝试效力待核，只能查询同一原请求号。');
 if(s.sourceState!=='ready')errors.push('当前测量、质量或完整来源不齐；保原意图，不用0续办。');
 if(!u||u<=0n||!o||o<=0n)errors.push('本次耗用与产出须为严格正数，最多6位小数；不按件数推重量。');
 if(u!==null&&o!==null&&(u!==qty(measurements[c.route].use)||o!==qty(measurements[c.route].output)))errors.push('本例已具原测量固定为耗用'+measurements[c.route].use+'kg/产出'+measurements[c.route].output+'kg；改量需另有实际测量和准入原件，不能只改输入沿用旧证。');
 const available=qty(c.route==='staged_use'?c.holding:c.route==='direct_issue'?c.warehouse:c.residual);
 if(u!==null&&u>available)errors.push('超过本次真实来源的可耗用份额；库存、受领和现场余料不可互借。');
 if(o!==null&&o>100000000n)errors.push('超过本例已准输出计划/完成口径100kg；须另行核原计划。');
 if(!validTime(f.occurred))errors.push('填写真实发生时刻，业务日和记录时刻另保。');
 if(!f.reason.trim())errors.push('说明本次登记原因。');
 if(s.inputMode==='manual'){const a=qty(f.minutes),b=qty(f.allocated);if(a===null||b===null||a>60000000n||b>a)errors.push('本例原工作区间09:00—10:00；实际分钟不超过60，分配不超过实际。');}
 return errors;
}
function record(c,op){const u=qty(op.form.use),o=qty(op.form.output),before={warehouse:c.warehouse,holding:c.holding,residual:c.residual,nativeUsed:c.nativeUsed,pendingOutput:c.pendingOutput};
 const after={...before,nativeUsed:show(qty(c.nativeUsed)+u),pendingOutput:show(qty(c.pendingOutput)+o)};
 if(c.route==='staged_use')after.holding=show(qty(c.holding)-u);
 if(c.route==='direct_issue')after.warehouse=show(qty(c.warehouse)-u);
 if(c.route==='direct_remainder')after.residual=show(qty(c.residual)-u);
 const report={id:`RPT-2026-${String(Object.keys(routes).indexOf(c.route)+1).padStart(2,'0')}`,code:op.code,av:op.av,key:op.key,eventKey:`DEV-2026-${String(Object.keys(routes).indexOf(c.route)+1).padStart(2,'0')}`,form:op.form,inputMode:op.inputMode,before,after,nativeUseId:`LY-2026-${String(Object.keys(routes).indexOf(c.route)+1).padStart(2,'0')}`,newDirectAnchor:c.route==='direct_issue'?'ZD-2026-02':null,originalDirectAnchor:c.route==='direct_remainder'?'ZD-2026-03':null,classifiedUseEvent:null,quality:'pending',completion:op.form.output,labor:op.inputMode==='manual'?{employee:'本地员工甲',actual:op.form.minutes,allocated:op.form.allocated}:null};
 return {...c,...after,report,pending:null,read:false,error:'',history:[...c.history,report]};
}
export function reducer(s,a){if(a.type==='RESET_TRANSIENT')return {...s,panel:null,cases:Object.fromEntries(Object.entries(s.cases).map(([k,v])=>[k,{...v,read:false,error:''}]))};
 if(a.type==='PANEL')return {...s,panel:a.panel};
 if(a.type==='SELECT'){if(current(s).pending)return s;return {...s,selected:a.value,panel:null,cases:{...s.cases,[a.value]:{...s.cases[a.value],read:false,error:''}}};}
 if(a.type==='MODE'){if(current(s).pending)return s;return {...s,inputMode:a.value,cases:{...s.cases,[s.selected]:{...current(s),read:false,error:''}}};}
 if(a.type==='SOURCE'){if(current(s).pending)return s;return {...s,sourceState:a.value,cases:{...s.cases,[s.selected]:{...current(s),read:false,error:''}}};}
 const c=current(s);let next=c;
 if(a.type==='FORM'&&!c.pending&&!c.report)next={...c,form:{...c.form,[a.key]:a.value},read:false,error:''};
 if(a.type==='READ')next={...c,read:a.value};
 if(a.type==='SUBMIT'){const errors=validate(s);if(!c.read)errors.push('先查阅本次原来源、独立批准和实际作用范围；勾选不代实测或授权。');if(errors.length)next={...c,error:errors.join(' ')};else {const op={...identities[s.inputMode],inputMode:s.inputMode,form:structuredClone(c.form),key:`RPT-2026-ORIG-${String(Object.keys(routes).indexOf(s.selected)+1).padStart(2,'0')}`};next=a.unknown?{...c,pending:op,read:false,error:''}:record(c,op);}}
 if(a.type==='QUERY'&&c.pending)next={...c,error:'同原请求号回执仍未知；保冻结输入，不换入口、换键或补成功报告。'};
 return {...s,cases:{...s.cases,[s.selected]:next}};
}
