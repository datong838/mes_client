// @ts-nocheck — 视觉稿移植（八十九节）
import {utc6,instant} from './physicalCodec';
const requireAt=value=>{if(!utc6(value))throw new TypeError('业务数据时点必须是真实UTC6。');return instant(value);};
export function addPhysicalMicros(value,delta){
  const total=requireAt(value)+BigInt(delta);let ms=total/1000n,tail=total%1000n;
  if(tail<0n){ms--;tail+=1000n;}
  const number=Number(ms);if(!Number.isSafeInteger(number))throw new RangeError('案例时点超范围。');
  const iso=new Date(number).toISOString(),out=iso.slice(0,-1)+String(tail).padStart(3,'0')+'Z';
  if(!utc6(out))throw new RangeError('案例时点不在四位年UTC6范围。');return out;
}
function latest(values){return values.filter(utc6).reduce((a,b)=>a===null||instant(a)<instant(b)?b:a,null);}
export function attemptPhysicalTimes(aggregate,baseAt){
  requireAt(baseAt);const t=aggregate?.attempt;
  if(!t)return {reservedAt:baseAt,startedAt:null,finishedAt:null};
  const birth=aggregate.history?.attemptResolutions?.find(x=>x.attemptId===t.id&&x.beforeVersion==='0'&&x.afterVersion==='1');
  const reservedAt=t.reservedAt||birth?.occurredAt;
  requireAt(reservedAt);
  if(t.reservedAt&&birth?.occurredAt&&t.reservedAt!==birth.occurredAt)throw new Error('reservation时点与真实初生resolution不等。');
  const startedAt=t.startedAt||addPhysicalMicros(reservedAt,1000000n);
  const finishedAt=addPhysicalMicros(startedAt,100000n);
  return {reservedAt,startedAt,finishedAt};
}
// A deterministic local case clock, not the host wall clock or a device command.
// Action completion advances; physical actual times retain their original roles.
export function physicalActionAt(kind,aggregate,scenario,baseAt){
  requireAt(baseAt);
  const last=latest([baseAt,aggregate?.lastTransitionAt]);
  if(kind==='record')return baseAt;
  if(kind==='reserve')return aggregate?.lastTransitionAt?addPhysicalMicros(last,1n):baseAt;
  const times=attemptPhysicalTimes(aggregate,baseAt);
  if(kind==='recordStarted'||kind==='start')return latest([addPhysicalMicros(times.startedAt,1n),addPhysicalMicros(last,1n)]);
  if(kind==='recordOutcome'||kind==='outcome')return latest([addPhysicalMicros(times.finishedAt,2n),addPhysicalMicros(last,1n)]);
  if(kind==='reconcileUnknown'||kind==='reconcile')return addPhysicalMicros(latest([last,...(aggregate?.outcomes||[]).map(x=>x.observedAt)]),1000000n);
  if(kind==='cancelBeforeStart'||kind==='cancel')return addPhysicalMicros(last,1n);
  throw new TypeError('未知合成动作时钟。');
}
