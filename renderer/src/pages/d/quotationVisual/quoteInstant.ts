// @ts-nocheck — 视觉稿移植（九十三节）
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';
// Exact comparison at the existing reader's supported 1..9 fractional digits.
// No Date.parse milliseconds, float fractions, rewritten timestamps or timezone guesses.
export function quoteInstantNanoseconds(value){
 if(typeof value!=='string'||!isOffsetDateTime(value))return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!m)return null;const year=Number(m[1]),month=Number(m[2]),day=Number(m[3]),y=BigInt(year-1),leap=year%4===0&&(year%100!==0||year%400===0),monthDays=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 const days=365n*y+y/4n-y/100n+y/400n+BigInt(monthDays.slice(0,month-1).reduce((a,b)=>a+b,0)+day-1);
 const offset=m[8]==='Z'?0:(m[8][0]==='-'?-1:1)*(Number(m[8].slice(1,3))*60+Number(m[8].slice(4,6)));
 const seconds=days*86400n+BigInt(Number(m[4])*3600+Number(m[5])*60+Number(m[6]||0)-offset*60);
 return seconds*1000000000n+BigInt((m[7]||'').padEnd(9,'0'));
}
export function compareQuoteInstants(left,right){const a=quoteInstantNanoseconds(left),b=quoteInstantNanoseconds(right);return a===null||b===null?null:a<b?-1:a>b?1:0;}
