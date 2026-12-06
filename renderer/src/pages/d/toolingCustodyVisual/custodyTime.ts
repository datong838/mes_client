// @ts-nocheck — 视觉稿移植（九十节）
import {isOffsetDateTime} from '../../../components/visualShared/calendarTime';

// The custody contract keeps the original offset in the evidence and compares
// instants at the database's six-digit precision. Date.parse alone loses the
// last three fractional digits and normalizes some invalid calendar dates.
export function custodyInstantMicros(value) {
  if (typeof value !== 'string' || !isOffsetDateTime(value)) return null;
  const parts = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!parts) return null;
  const wholeSecond = Date.parse(parts[1] + parts[3]);
  if (!Number.isSafeInteger(wholeSecond)) return null;
  return BigInt(wholeSecond) * 1000n + BigInt((parts[2] || '').padEnd(6, '0'));
}
