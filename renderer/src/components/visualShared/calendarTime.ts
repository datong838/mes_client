// @ts-nocheck — 视觉稿通用件移植
// Calendar validity is separate from timezone parsing: Date.parse normalizes some invalid dates.
export function isCalendarDate(value){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');if(!m)return false;const[y,mo,d]=m.slice(1).map(Number),leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];return y>0&&mo>0&&mo<=12&&d>0&&d<=days[mo-1];}
export function isOffsetDateTime(value){const m=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/.exec(value||'');return !!m&&isCalendarDate(m[1])&&Number(m[2])<24&&Number(m[3])<60&&Number(m[4]||0)<60&&Number.isFinite(Date.parse(value));}
