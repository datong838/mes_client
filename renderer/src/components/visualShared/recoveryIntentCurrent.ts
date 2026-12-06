// @ts-nocheck — 视觉稿通用件移植（八十五节）
// A current read joins on the actual same producer line/capacity; original history stays frozen.
export function currentRecoveryIntent(intent, handoff, planning) {
  if (!intent || intent.id !== handoff?.line?.id || intent.capacityId !== handoff?.capacity?.id || !planning) return intent;
  if (!planning.current?.access || planning.unknown) return { ...intent, used: null, currentRead: 'unavailable' };
  const c = planning.current.capacity;
  if (!c || c.id !== intent.capacityId || c.quantity !== intent.quantity || !/^[1-9]\d*$/.test(c.quantity) || !/^(0|[1-9]\d*)$/.test(c.used) || !/^[1-9]\d*$/.test(c.expectedVersion) || BigInt(c.used)>BigInt(c.quantity)) return { ...intent, used: null, currentRead: 'unavailable' };
  return { ...intent, used: c.used, capacityVersion: c.expectedVersion, currentRead: 'same_writer_current' };
}
