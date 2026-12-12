// @ts-nocheck — 视觉稿移植（八十八节）
// Named synthetic SHOP-03 fixtures, not a writer, admission service or full wire response.
export const identities = {
  observe: ['resource.recordActualObservation', 'AV458-bf35bccee874a7f4acc0'],
  clear: ['resource.clearActualHold', 'AV458-9d608a90b8c2eae29a51'],
};
export function initialObservation() {
  return {
    resource: 'EQ-2026-01', resourceVersion: '4', stateVersion: '7', epoch: 3,
    state: 'occupied', observedAt: '2026-10-26T09:00:00+08:00',
    holds: [{ id: 'HOLD-2026-01', version: '2', state: 'active', startedAt: '2026-10-26T08:00:00+08:00', purpose: 'production', attribution: '原执行 EXEC-2026-01' }],
    observations: [], resolutions: [], receipts: [],
    bookingState: 'active', qualification: 'pending', inventory: '500',
  };
}
function time(value) {
  if (!/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return NaN;
  return Date.parse(value);
}
export function checkObservation(state, input) {
  if (!input.authorized) return '当前身份没有登记权限；查阅许可不能代替操作许可。';
  if (state.receipts.some(r => r.key === input.key)) return '请读取原回执，不重复登记。';
  if (input.expectedVersion !== state.stateVersion) return '现场版本已变化，重新读取后再核对。';
  if (!input.evidence || !input.policy || !input.reason?.trim()) return '先准备指定证据、有效政策和登记原因。';
  if (!Number.isFinite(time(input.observedAt)) || time(input.observedAt) > time(input.now)) return '观察时刻须含时区且不能晚于当前核实时刻。';
  if (!['unknown', 'idle', 'occupied'].includes(input.observedState)) return '请选择实际观察状态。';
  const active = state.holds.filter(h => h.state === 'active');
  if (input.observedState === 'idle' && active.length) return '原实际占用尚未解除，不能登记为空闲。';
  if (input.observedState === 'occupied' && !active.length) return '本代表案例没有可核对占用；未归属占用另需完整明细。';
  return null;
}
export function recordObservation(state, input) {
  const prior = state.receipts.find(r => r.key === input.key);
  if (prior) return { state, result: prior.result, replay: true };
  const error = checkObservation(state, input);
  if (error) return { state, error };
  const adopted = time(input.observedAt) > time(state.observedAt);
  if (time(input.observedAt) === time(state.observedAt)) return { state, error: '同一观察时刻的新证据需要另行核对，本代表案例不猜定覆盖顺序。' };
  const version = adopted ? String(BigInt(state.stateVersion) + 1n) : state.stateVersion;
  const epoch = state.epoch + (adopted ? 1 : 0);
  const result = { observationId: `OBS-2026-${state.observations.length + 1}`, actualStateId: 'ACTUAL-2026-01', actualStateVersion: version, adoptedToCurrent: adopted, createdHoldCount: 0, activeHoldCount: state.holds.filter(h => h.state === 'active').length, constraintsEpoch: epoch, observedHoldDetailCount: input.observedState === 'idle' ? 0 : state.holds.filter(h => h.state === 'active').length };
  return { result, state: { ...state, state: adopted ? input.observedState : state.state, observedAt: adopted ? input.observedAt : state.observedAt, stateVersion: version, epoch, observations: [...state.observations, { ...result, observedAt: input.observedAt, observedState: input.observedState, evidence: input.evidence }], receipts: [...state.receipts, { key: input.key, result }] } };
}
export function clearHold(state, input) {
  const prior = state.receipts.find(r => r.key === input.key);
  if (prior) return { state, result: prior.result, replay: true };
  if (!input.authorized) return { state, error: '当前身份没有解除权限。' };
  const hold = state.holds.find(h => h.id === input.holdId);
  if (!hold || hold.state !== 'active') return { state, error: '原占用不存在或已解除，先读取原事实。' };
  if (input.expectedVersion !== state.stateVersion || input.holdVersion !== hold.version) return { state, error: '现场或原占用版本变化，重新读取。' };
  if (!input.evidence || !input.policy || !input.reason?.trim() || !input.policyAllowsClear) return { state, error: '尚无完整清空证据或政策许可；离岗、超时不代替实物清空。' };
  if (!Number.isFinite(time(input.clearedAt)) || time(input.clearedAt) < time(hold.startedAt) || time(input.clearedAt) < time(state.observedAt) || time(input.clearedAt) > time(input.now)) return { state, error: '解除时刻应在原占用与当前观察之后，且不能晚于核实当前时刻。' };
  const holds = state.holds.map(h => h.id === hold.id ? { ...h, state: 'released', version: String(BigInt(h.version) + 1n), clearedAt: input.clearedAt } : h);
  const last = !holds.some(h => h.state === 'active');
  const version = String(BigInt(state.stateVersion) + 1n);
  const result = { holdId: hold.id, resolutionId: `CLEAR-2026-${state.resolutions.length + 1}`, holdVersion: holds.find(h => h.id === hold.id).version, actualStateId: 'DRILL-ACTUAL-01', actualStateVersion: version, constraintsEpoch: state.epoch + 1 };
  return { result, state: { ...state, holds, state: last ? 'unknown' : state.state, stateVersion: version, observedAt: last ? input.clearedAt : state.observedAt, epoch: state.epoch + 1, resolutions: [...state.resolutions, { ...result, clearedAt: input.clearedAt, evidence: input.evidence }], observations: last ? [...state.observations, { observationId: `DRILL-CLEAR-OBS-${state.resolutions.length + 1}`, observedState: 'unknown', observedAt: input.clearedAt, adoptedToCurrent: true, reason: '仅原占用已清，整体尚未确认' }] : state.observations, receipts: [...state.receipts, { key: input.key, result }] } };
}
