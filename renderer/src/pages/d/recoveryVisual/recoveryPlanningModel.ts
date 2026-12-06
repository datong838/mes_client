// @ts-nocheck — 视觉稿移植（九十四节）
// Bounded same-object synthetic producer. No service, schema or business API registration.
import { isCalendarDate } from '../../../components/visualShared/calendarTime';
const copy = x => structuredClone(x);
export const canonical = x => Array.isArray(x) ? '[' + x.map(canonical).join(',') + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canonical(x[k])).join(',') + '}' : JSON.stringify(x);
export async function digest(x) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(x))); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
export const planIds = { snapshot: 'DEMO-RECOVERY5-INPUT-1', inputTask: 'DEMO-RECOVERY5-INPUT-TASK', inputReopen: 'DEMO-RECOVERY5-INPUT-REOPEN', simulation: 'DEMO-RECOVERY5-SIMULATION', revision: 'DEMO-RECOVERY5-CANDIDATE-REV', release: 'DEMO-RECOVERY5-RELEASE', formalRevision: 'DEMO-RECOVERY5-FORMAL-REV' };
export const planResources = [
  { id: 'DEMO-RECOVERY5-PRESS-B', name: '恢复任务专用机台B', type: 'equipment', capacity: 'DEMO-RECOVERY5-PRESS-CAP-R2', calendar: 'DEMO-RECOVERY5-PRESS-CAL-R3', capabilities: ['DEMO-RECOVERY5-PRESS-CG60-R4'] },
  { id: 'DEMO-RECOVERY5-DIE-CG60', name: '本案CG-60模具', type: 'mold', capacity: 'DEMO-RECOVERY5-DIE-CAP-R1', calendar: 'DEMO-RECOVERY5-DIE-CAL-R2', capabilities: [] },
  { id: 'DEMO-RECOVERY5-EMPLOYEE-LIN', name: '林舟 · 本案实际员工', type: 'employee', capacity: 'DEMO-RECOVERY5-EMP-CAP-R1', calendar: 'DEMO-RECOVERY5-EMP-CAL-R3', capabilities: [] },
];
export const defaultPlanForm = { businessDate: '2026-10-26', reason: '本案恢复5支按固定新候选3支与2支采纳', seed: 'recovery-five-fixed-1', commitmentMode: 'confirmed' };
export function initialRecoveryPlanning(handoff) {
  if (!handoff?.line?.id || handoff.line.quantity !== '5' || handoff.capacity?.used !== '0') throw Error('本次新意图完整来源尚未取得。');
  return { handoff: copy(handoff), form: copy(defaultPlanForm), role: 'planner', clock: '2026-10-26T03:20:00Z', current: {
    capacity: copy(handoff.capacity), sourceVersion: '1', predicatesVersion: '1', resourceVersion: '1', eligible: true, access: true,
  }, freeze: null, simulation: null, release: null, assignmentsRead: false, unknown: null, history: [], error: '' };
}
export function planningSources(h) {
  return {
    workOperation: { id: h.line.workOperationId, version: '17', productionOrderId: 'DEMO-RECOVERY5-PRODUCTION-ORDER', operationTypeId:'DEMO-OPERATION-EXTRUSION', specRevisionId:'DEMO-RECOVERY5-SPEC-R7', siteId: 'DEMO-SITE-A', uomId: h.line.uom, engineering: 'DEMO-RECOVERY5-ENGINEERING-R7' },
    classification: { id: 'DEMO-RECOVERY5-NORMAL-CLASSIFICATION-R1', policy: 'DEMO-RECOVERY5-COMPLETION-POLICY-R3', planned: '100', normalCompleted: '40', grossClosed: '20', normalCommitted: '40', ordinaryAvailable: '0',
      commitments: [{ id: h.oldAssignment.id, unperformed: '30' }, { id: 'DEMO-EXISTING-NORMAL-SUCCESSOR-10', unperformed: '10' }],
      note: '本工序普通未发生30支已在原派工承诺内，移出10支有指定既存继任承诺，只计一次；恢复来源不混入普通完成或承诺。' },
    resources: planResources.map(r => ({ ...r, version: '1', constraintsEpoch: '4', scopeRecord: 'DEMO-RECOVERY5-COMPLETE-' + r.type,
      bookings: [], activeHolds: [], bookingAbsenceRecord: 'DEMO-RECOVERY5-BOOKING-ABSENCE-' + r.type, currentObservation: 'DEMO-RECOVERY5-OBS-' + r.type,
      qualification: 'DEMO-RECOVERY5-QUALIFICATION-' + r.type, currentState: 'idle', actualObservedAt: '2026-10-26T03:05:00Z' })),
    material: { id: 'DEMO-RECOVERY5-STOCK-BALANCE', version: '9', stock: '100', otherReserved: '20', available: '80', uomId: 'DEMO-UOM-KG', qualifiedUse: 'DEMO-RECOVERY5-MATERIAL-QUALITY-R2', recipe: { id: 'DEMO-RECOVERY5-RECIPE-R7', kgPerPiece: '2', scope: '本指定本页，不是全企业公式' } },
    customer: { applicationId: 'DEMO-RECOVERY5-CUSTOMER-USE', revision: '3', scope: 'DEMO-RECOVERY5-CUSTOMER-SCOPE', eligibility: 'eligible' },
    policies: { scheduling: 'DEMO-RECOVERY5-SCHEDULE-POLICY-R4', completion: 'DEMO-RECOVERY5-COMPLETION-POLICY-R3', algorithm: 'DEMO-RECOVERY5-ALGORITHM-R2', reservation: 'DEMO-RECOVERY5-RESERVATION-POLICY-R2', start: 'DEMO-RECOVERY5-START-POLICY-R5' },
    lineage: { originalClosure: h.originalClosure, oldAssignment: h.oldAssignment, oldBalance: h.oldBalance, priorIntent: h.priorIntent, newIntent: h.line,
      predicate: { id: 'DEMO-RECOVERY5-ALL-TIME-REOPEN-PREDICATE', kind: 'reopen_intents_for_operation', workOperationId: h.line.workOperationId, allTime: true,
        lines: [h.priorIntent.id, h.line.id], priorConsumptionIds: h.priorIntent.consumptions.map(x => x.id), complete: true } },
    capture: { sourceVersion: '1', predicatesVersion: '1', capturedAt: '2026-10-26T03:10:00Z', expiresAt: '2026-10-26T04:00:00Z', authorityRecord: 'DEMO-RECOVERY5-PLAN-PURPOSE-R1', period: 'DEMO-RECOVERY5-OPEN-PERIOD', routeEpoch: '4' },
  };
}
export function freezeBusiness(s) {
  const h = s.handoff, src = planningSources(h);
  return { businessDate: s.form.businessDate, reason: s.form.reason, payload: {
    siteId: src.workOperation.siteId, workOperations: [{ id: h.line.workOperationId, expectedVersion: src.workOperation.version }],
    resources: src.resources.map(r => ({ resourceRef: { id: r.id, expectedVersion: r.version }, capacityRevisionId: r.capacity, calendarRevisionId: r.calendar, capabilityRevisionIds: r.capabilities })),
    horizonStart: '2026-10-27T00:00:00Z', horizonEnd: '2026-10-27T02:00:00Z', policyRevisionId: src.policies.scheduling,
    completionPolicyRevisionId: src.policies.completion, algorithmRevisionId: src.policies.algorithm,
    objectiveWeights: { dueDate: '1', changeover: '0', energy: '0' },
    reopenIntents: [{ lineId: h.line.id, capacity: { id: s.current.capacity.id, expectedVersion: s.current.capacity.expectedVersion } }],
  } };
}
export function simulateBusiness(s) { return { businessDate: s.form.businessDate, reason: s.form.reason, payload: { inputSnapshotId: s.freeze.result.inputSnapshotId, inputDigest: s.freeze.result.inputDigest, seed: s.form.seed } }; }
export function releaseBusiness(s) { return { businessDate: s.form.businessDate, reason: s.form.reason, payload: {
  candidateRevision: { id: s.simulation.result.candidateRevisionId, expectedVersion: s.simulation.revisionVersion }, simulationId: s.simulation.result.simulationId,
  inputSnapshotId: s.freeze.result.inputSnapshotId, inputDigest: s.freeze.result.inputDigest,
  candidateAssignmentIds: s.simulation.candidates.map(x => x.id), materialReservationPolicyRevisionId: s.freeze.sources.policies.reservation,
  startPolicyRevisionId: s.freeze.sources.policies.start, commitmentMode: s.form.commitmentMode, cutoverAt: '2026-10-27T00:00:00Z',
} }; }
export function releaseDependencies(s) { return { snapshotDigest: s.freeze.result.inputDigest, candidateDigest: s.simulation.candidateDigest, sourceVersion: s.current.sourceVersion, predicatesVersion: s.current.predicatesVersion, resourceVersion: s.current.resourceVersion, capacity: s.current.capacity, customer: s.freeze.sources.customer, policies: s.freeze.sources.policies }; }
function check(s, condition, message) { if (!condition) throw Error(message); }
function freezeRows(h,src) {
  const base={tenant_id:'DEMO-TENANT',created_by:'DEMO-PLANNER',created_at:src.capture.capturedAt,snapshot_id:planIds.snapshot};
  const cl=src.classification,m=src.material;
  const inputTask={...base,id:planIds.inputTask,work_operation_id:src.workOperation.id,production_order_id:src.workOperation.productionOrderId,source_version:src.workOperation.version,planned_qty:cl.planned,completed_qty:cl.normalCompleted,committed_qty:cl.normalCommitted,closed_qty:cl.grossClosed,remaining_qty:cl.ordinaryAvailable,uom_id:src.workOperation.uomId,completion_policy_revision_id:src.policies.completion};
  const inputResources=src.resources.map((r,i)=>({...base,id:'DEMO-RECOVERY5-INPUT-RESOURCE-'+(i+1),resource_id:r.id,source_version:r.version,constraints_epoch:r.constraintsEpoch,mode:'exclusive',capacity_revision_id:r.capacity,calendar_revision_id:r.calendar}));
  const inputCapabilities=src.resources.flatMap((r,i)=>r.capabilities.map((id,j)=>({...base,id:`DEMO-RECOVERY5-INPUT-CAPABILITY-${i+1}-${j+1}`,input_resource_id:inputResources[i].id,resource_id:r.id,capability_revision_id:id,operation_type_id:src.workOperation.operationTypeId,spec_revision_id:src.workOperation.specRevisionId})));
  const inputMaterial={...base,id:'DEMO-RECOVERY5-INPUT-MATERIAL',balance_id:m.id,source_version:m.version,source_qty:m.stock,reserved_qty:m.otherReserved,available_qty:m.available,uom_id:m.uomId,policy_revision_id:src.policies.reservation};
  return {inputTask,inputResources,inputCapabilities,inputMaterial};
}
function checkActualRelease(s) {
  const events=s.history.filter(x=>x.command==='schedule.release');
  check(s,events.length===1&&s.release&&Array.isArray(s.release.assignments)&&s.release.assignments.length===s.release.result.assignmentCount,'本次实际新安排完整记录尚不可读取，不能以计数推明细。');
  const e=events[0];
  const original=s.handoff.capacity,consumed=s.release.consumptions.reduce((n,c)=>n+BigInt(c.quantity),0n);
  const capacityAtRelease={...original,used:(BigInt(original.used)+consumed).toString(),expectedVersion:(BigInt(original.expectedVersion)+1n).toString()};
  check(s,consumed===5n&&s.release.consumptions.every(c=>c.capacity_id===original.id&&c.capacity_version_before===original.expectedVersion&&c.capacity_version_after===capacityAtRelease.expectedVersion),'原额度消费行不完整或不符原采纳事实。');
  check(s,e.idempotencyKey==='DEMO-RECOVERY5-RELEASE-KEY'&&canonical(e.input)===canonical(s.release.business)&&canonical(e.result)===canonical(s.release.result)&&canonical(e.postReadProjection?.assignments)===canonical(s.release.assignments)&&canonical(e.postReadProjection?.consumptions)===canonical(s.release.consumptions)&&canonical(e.postReadProjection?.capacity)===canonical(capacityAtRelease),'原提交、原结果与实际writer明细不一致，保留原尝试核查。');
  if(s.unknown)check(s,s.unknown.command===e.command&&s.unknown.idempotencyKey===e.idempotencyKey&&canonical(s.unknown.input)===canonical(e.input),'未知提交的原编号或原冻结输入不同，不得冒原回执已核。');
}
export function readActualRecoveryAssignments(s) {
  check(s,s?.current?.access&&s.assignmentsRead&&!s.unknown,'尚未有权读取本次实际新安排，不能跳过前岗或用计数补明细。');
  checkActualRelease(s);return copy(s.release.assignments);
}
async function checkSnapshot(s) {
  check(s, await digest({business:s.freeze.business,sources:s.freeze.sources})===s.freeze.result.inputDigest,'原冻结档案内容或源已改变，不能仅沿原摘要字符串继续。');
  const h=s.handoff, expected={id:planIds.inputReopen,snapshot_id:planIds.snapshot,input_task_id:planIds.inputTask,work_operation_id:h.line.workOperationId,reopen_line_id:h.line.id,capacity_id:h.capacity.id,source_capacity_version:h.capacity.expectedVersion,quantity:h.capacity.quantity,used_qty:h.capacity.used,available_qty:(BigInt(h.capacity.quantity)-BigInt(h.capacity.used)).toString(),uom_id:h.line.uom};
  check(s, canonical(s.freeze.inputReopen)===canonical(expected),'当时恢复额度行与原实际新意图的版、量或父链不一致。');
  const rows=freezeRows(s.handoff,s.freeze.sources);
  for(const [k,v]of Object.entries(rows))check(s,canonical(s.freeze[k])===canonical(v),'实际冻结任务、资源、能力或材料行缺失或不符原来源。');
}
export async function recoveryPlanningCommand(state, command, approval) {
  const s = copy(state);
  try {
    check(s, s.current.access, '当前用途读取或办理范围已撤销；原事实保留，不能沿旧查阅继续。');
    if (command === 'query') { check(s, s.unknown && s.release, '没有可读取的原未知提交。');checkActualRelease(s); s.unknown = null; s.error = ''; return s; }
    check(s, !s.unknown, '原采纳结果尚未确定，只查原提交编号，不换键重发。');
    if (command === 'readAssignments') { check(s, s.release && s.role === 'reader', '须由派工接力岗读取本次已产生的新安排。');checkActualRelease(s); s.assignmentsRead = true; s.error = ''; return s; }
    check(s, isCalendarDate(s.form.businessDate) && typeof s.form.reason === 'string' && s.form.reason.trim() && s.form.reason.length <= 2000, '请填写合法业务日期和2000字以内的办理原因。');
    if (command === 'freeze') {
      check(s, s.role === 'planner', '本步由生产计划办理。'); check(s, !s.freeze, '本次冻结原件已记录，不覆盖原输入或替它自动重签批准。');
      check(s, s.current.eligible && s.current.sourceVersion === '1' && s.current.predicatesVersion === '1' && s.current.resourceVersion === '1', '本案当前来源或集合已变，须完整重捕获及新的准确独立审查；本页不补造新批准。');
      const business = freezeBusiness(s), sources = planningSources(s.handoff), inputDigest = await digest({ business, sources });
      check(s,Number.isFinite(Date.parse(s.clock))&&Date.parse(s.clock)>=Date.parse(sources.capture.capturedAt)&&Date.parse(s.clock)<Date.parse(sources.capture.expiresAt),'当前捕获源已过期或捕获时点尚未到，不能生成ready输入。');
      const sourceRecords = [sources.workOperation, sources.classification, ...sources.resources, sources.material, sources.customer, sources.policies, sources.lineage, sources.capture];
      const result = { inputSnapshotId: planIds.snapshot, inputDigest, capturedAt: sources.capture.capturedAt, expiresAt: sources.capture.expiresAt,
        state: 'ready', sourceCount: sourceRecords.length, taskCount: 1, resourceCount: 3, materialCount: 1, reopenIntentCount: 1 };
      s.freeze = { business, result, sources, sourceRecords,...freezeRows(s.handoff,sources), inputReopen: { id: planIds.inputReopen, snapshot_id: planIds.snapshot, input_task_id: planIds.inputTask, work_operation_id: s.handoff.line.workOperationId,
        reopen_line_id: s.handoff.line.id, capacity_id: s.current.capacity.id, source_capacity_version: s.current.capacity.expectedVersion, quantity: '5', used_qty: s.current.capacity.used, available_qty: (5n - BigInt(s.current.capacity.used)).toString(), uom_id: s.handoff.line.uom } };
      s.history.push({ command: 'schedule.freezeInputs', input: business, result: copy(result), idempotencyKey: 'DEMO-RECOVERY5-FREEZE-KEY' });
    } else if (command === 'simulate') {
      check(s, s.role === 'planner' && s.freeze && !s.simulation, '先取得本次完整冻结，已有仿真不重写。');
      await checkSnapshot(s);
      check(s, s.freeze.result.state === 'ready' && s.form.seed === defaultPlanForm.seed, '本案仅有已登记固定求解种子；新种子不能借原批准。');
      check(s, canonical(freezeBusiness(s)) === canonical(s.freeze.business), '当前业务输入不同于原冻结，不能改名沿用旧快照。');
      check(s, Date.parse(s.clock) < Date.parse(s.freeze.result.expiresAt), '原冻结已到期，保留历史；本例不能重准备自动获得新批准。');
      const business = simulateBusiness(s), candidates = ['3', '2'].map((quantity, i) => ({ id: 'DEMO-RECOVERY5-CANDIDATE-' + (i + 1), simulation_id: planIds.simulation, snapshot_id: planIds.snapshot,
        input_task_id: planIds.inputTask, input_reopen_id: planIds.inputReopen, reopen_line_id: s.handoff.line.id, work_operation_id: s.handoff.line.workOperationId, planned_qty: quantity, uom_id: s.handoff.line.uom,
        starts_at: i ? '2026-10-27T00:30:00Z' : '2026-10-27T00:00:00Z', ends_at: i ? '2026-10-27T01:00:00Z' : '2026-10-27T00:30:00Z',
        resources: planResources.map((r, j) => ({ id: `DEMO-RECOVERY5-CANDIDATE-RESOURCE-${i + 1}-${j + 1}`,candidate_assignment_id:'DEMO-RECOVERY5-CANDIDATE-'+(i+1),simulation_id:planIds.simulation,snapshot_id:planIds.snapshot,input_resource_id:s.freeze.inputResources[j].id,resource_id: r.id, name: r.name,role:j===0?'primary':j===1?'mold':'person', mode: 'exclusive', purpose: 'setup',demand_qty:null,uom_id:null,input_capability_id:j===0?s.freeze.inputCapabilities[0].id:null,starts_at:i?'2026-10-27T00:30:00Z':'2026-10-27T00:00:00Z',ends_at:i?'2026-10-27T01:00:00Z':'2026-10-27T00:30:00Z' })),
        material: { id: 'DEMO-RECOVERY5-CANDIDATE-MATERIAL-' + (i + 1),candidate_assignment_id:'DEMO-RECOVERY5-CANDIDATE-'+(i+1),simulation_id:planIds.simulation,snapshot_id:planIds.snapshot,input_material_id:s.freeze.inputMaterial.id, balance_id: s.freeze.sources.material.id, quantity: (BigInt(quantity) * 2n).toString(),required_qty:(BigInt(quantity)*2n).toString(), uom_id: 'DEMO-UOM-KG',bom_line_id:'DEMO-RECOVERY5-BOM-LINE-R7',policy_revision_id:s.freeze.sources.material.recipe.id } }));
      const result = { simulationId: planIds.simulation, inputSnapshotId: planIds.snapshot, inputDigest: s.freeze.result.inputDigest, candidateRevisionId: planIds.revision, state: 'feasible', terminationCode: 'FIXED_REGISTERED_CASE_SOLVED', candidateCount: candidates.length, blockerCount: 0 };
      s.simulation = { business, result, revisionVersion: '1', candidates, candidateDigest: await digest(candidates) };
      s.history.push({ command: 'schedule.simulate', input: business, result: copy(result), idempotencyKey: 'DEMO-RECOVERY5-SIMULATE-KEY' });
    } else if (command === 'release' || command === 'releaseUnknown') {
      check(s, s.role === 'executor', '正式采纳由排程执行岗办理，页面切换不是运行授权。');
      check(s, s.freeze && s.simulation && !s.release, '须取得本次完整冻结及可行仿真；已产生的正式结果不重复写入。');
      await checkSnapshot(s);
      const business = releaseBusiness(s), deps = releaseDependencies(s);
      check(s, Number.isFinite(Date.parse(s.clock)) && Date.parse(s.clock) >= Date.parse(approval?.recordedAt) && Date.parse(s.clock) < Date.parse(s.freeze.result.expiresAt), '本例审核时点尚未到或原输入已过期，当前不能采纳。');
      check(s, s.simulation.result.state === 'feasible' && s.simulation.candidates.length === 2, '须选择本次真实可行候选的完整3＋2集合。');
      check(s, canonical(freezeBusiness(s)) === canonical(s.freeze.business), '当前业务输入不同于原冻结；不能继续借用原批准。');
      check(s, s.current.eligible && s.current.sourceVersion === s.freeze.sources.capture.sourceVersion && s.current.predicatesVersion === s.freeze.sources.capture.predicatesVersion && s.current.resourceVersion === '1', '当前资源、客户用途或完整集合已变化，原冻结可解释历史，不能直接采纳。');
      check(s, s.current.capacity.expectedVersion === s.freeze.inputReopen.source_capacity_version, '同一恢复额度版已变化，请重冻、重算及独立审查。');
      check(s, await digest(s.simulation.candidates) === s.simulation.candidateDigest, '原候选明细已变，不能修改副本后沿原批准采纳。');
      check(s, approval?.status === 'approved' && canonical(approval.intent) === canonical(business) && canonical(approval.dependencies) === canonical(deps), '缺少精确对应本案新候选/输入/全部选择和当前依赖的固定独立批准。准备或查阅不会重签。');
      check(s,approval.id==='DEMO-RECOVERY5-INDEPENDENT-RELEASE-APPROVAL'&&approval.reviewer==='陆正 · 独立排程审查'&&approval.recordedAt==='2026-10-26T03:15:00Z'&&approval.intentDigest===await digest(approval.intent)&&approval.dependencyDigest===await digest(approval.dependencies),'固定独立审核原件身份、审查人或内容校验不一致，不能由执行岗自批。');
      const chosen = s.simulation.candidates, q = chosen.reduce((n, c) => n + BigInt(c.planned_qty), 0n);
      check(s, q === 5n && q <= BigInt(s.current.capacity.quantity) - BigInt(s.current.capacity.used), '同一意图全部候选合计超过当前可用额度，不能拆项或换键超派。');
      for (const c of chosen) check(s, c.reopen_line_id === s.handoff.line.id && c.input_reopen_id === s.freeze.inputReopen.id && c.snapshot_id === s.freeze.result.inputSnapshotId && c.work_operation_id === s.handoff.line.workOperationId && c.uom_id === s.handoff.line.uom, '候选不是同一冻结、工序、主单位和恢复意图。');
      const before = s.current.capacity.expectedVersion, after = (BigInt(before) + 1n).toString();
      const assignments = chosen.map((c, i) => ({ id: 'DEMO-RECOVERY5-ASSIGNMENT-' + (i + 1), version: '1', releaseItemId: 'DEMO-RECOVERY5-RELEASE-ITEM-' + (i + 1), candidateId: c.id,
        snapshotId: c.snapshot_id, releaseId: planIds.release, workOperationId: c.work_operation_id, reopenLineId: c.reopen_line_id, quantity: c.planned_qty, uomId: c.uom_id, startsAt: c.starts_at, endsAt: c.ends_at,
        resources: c.resources.map((r, j) => ({ ...r, assignmentResourceId: `DEMO-RECOVERY5-ASSIGNMENT-RESOURCE-${i + 1}-${j + 1}`, bookingId: `DEMO-RECOVERY5-BOOKING-${i + 1}-${j + 1}`, bookingVersion: '1', bookingState: 'confirmed' })),
        material: { ...c.material, reservationId: 'DEMO-RECOVERY5-RESERVATION-' + (i + 1), fulfilled: '0' }, execution: null }));
      const consumptions = chosen.map((c, i) => ({ id: 'DEMO-RECOVERY5-CONSUMPTION-' + (i + 1), reopen_line_id: c.reopen_line_id, release_item_id: assignments[i].releaseItemId, work_operation_id: c.work_operation_id, uom_id: c.uom_id, quantity: c.planned_qty,
        receipt_id: 'DEMO-RECOVERY5-RELEASE-RECEIPT', capacity_id: s.current.capacity.id, capacity_version_before: before, capacity_version_after: after, input_reopen_id: c.input_reopen_id, snapshot_id: c.snapshot_id, candidate_assignment_id: c.id }));
      const result = { releaseId: planIds.release, releasedRevisionId: planIds.formalRevision, assignmentCount: assignments.length, bookingCount: assignments.reduce((n, x) => n + x.resources.length, 0), reservationCount: assignments.length, conditionalAssignmentCount: 0,
        customerEligibility: { complete: true, eligibility: 'eligible', unitCount: 1, archive: { id: 'DEMO-RECOVERY5-CUSTOMER-ARCHIVE', schemaRevisionId: 'DEMO-CUSTOMER-ARCHIVE-SCHEMA', sha256: await digest(s.freeze.sources.customer) }, applicationIds: [s.freeze.sources.customer.applicationId] } };
      s.current.capacity.used = (BigInt(s.current.capacity.used) + q).toString(); s.current.capacity.expectedVersion = after;
      s.release = { result, assignments, consumptions, business, approvalId: approval.id, oldFacts: copy(s.handoff), materialStockPreserved: '100', materialOtherReserved: '20', newReserved: '10' };
      s.history.push({ command: 'schedule.release', input: business, result: copy(result), idempotencyKey: 'DEMO-RECOVERY5-RELEASE-KEY', postReadProjection: { assignments: copy(assignments), consumptions: copy(consumptions), capacity: copy(s.current.capacity) } });
      if (command === 'releaseUnknown') s.unknown = { command: 'schedule.release', idempotencyKey: 'DEMO-RECOVERY5-RELEASE-KEY', input: copy(business), state: 'unknown_after_local_apply' };
    } else throw Error('未知本地步骤，未产生新事实。');
    s.error = ''; return s;
  } catch (error) { return { ...copy(state), error: error.message }; }
}
