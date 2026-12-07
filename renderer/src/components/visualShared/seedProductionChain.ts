// @ts-nocheck — 视觉稿演示数据播种（九十七节移植）
// Preloads the workspace session with the accomplished state of this app's
// production chain so opening any downstream page directly shows real content.
// Each key is written only when absent: once the visitor interacts, their own
// state always wins. All states are produced by the same model reducers the
// pages use, replaying the real operation sequence for this production order.
import { initial as sourcesInitial } from '../../pages/d/productionSourcesVisual/sourcesModel';
import { readProductionPlanIntake } from '../../pages/d/productionSourcesVisual/productionPlanIntake';
import {
  initialProductionInputs,
  productionInputReducer,
  productionInputFrame,
  canonicalInput,
} from '../../pages/d/productionSourcesVisual/productionPlanningInputs';
import {
  initialProductionSimulation,
  productionSimulationReducer,
} from '../../pages/d/productionSourcesVisual/productionFrozenSimulationModel';
import {
  initialCandidateReview,
  candidateReviewReducer,
  reviewScope,
  reviewCurrentSource,
} from '../../pages/d/productionSourcesVisual/productionCandidateReviewModel';
import {
  initialProductionRelease,
  productionReleaseReducer,
  releaseFrame,
} from '../../pages/d/productionSourcesVisual/productionScheduleReleaseModel';
import {
  readReleasedProduction,
  initialReleasedHandoff,
  releasedHandoffReducer,
} from '../../pages/d/productionSourcesVisual/productionReleasedHandoffModel';
import { initialStagedIssue, stagedIssueReducer } from '../../pages/d/productionSourcesVisual/stagedIssueModel';
import {
  initialSameOrderStart,
  sameOrderStartReducer,
} from '../../pages/d/productionSourcesVisual/sameOrderStartModel';
import {
  initialExecutionLifecycle,
  executionLifecycleReducer,
} from '../../pages/d/productionSourcesVisual/executionLifecycleModel';
import { initialOutputPlan, outputPlanReducer } from '../../pages/d/reportingVisual/outputPlanModel';
import { initialSameOrderReport, sameOrderReportReducer } from '../../pages/d/reportingVisual/sameOrderReportModel';
import { initialSameOrderReturn, sameOrderReturnReducer } from '../../pages/d/inventoryVisual/sameOrderReturnModel';
import {
  initialSameOrderInspection,
  sameOrderInspectionReducer,
} from '../../pages/d/qualityFull/sameOrderInspectionModel';
import { sha256 } from './localDigest';

const digest = x => sha256(canonicalInput(x));

export function seedProductionChain(store, { startBeforeScheduling = false } = {}) {
  const put = (key, value) => { if (!store.has(key)) store.set(key, value); };

  // pln01: released production source (upstream handoff already accomplished).
  put('pln01-production-sources-v1', sourcesInitial());
  if (startBeforeScheduling) return;
  const production = sourcesInitial();
  const intake = readProductionPlanIntake(production);
  if (intake.status !== 'confirmed' || !intake.production?.complete) return;
  const order = intake.productionOrderId;
  const releasedInputs = { productionSource: production };

  // pln02: read → freeze the complete planning inputs, then simulate the
  // frozen snapshot, request independent review, approve and release.
  const emptyRelease = initialProductionRelease();
  let inputs = productionInputReducer(
    initialProductionInputs(),
    { type: 'READ', intake, ledger: emptyRelease, issueLedger: null, executionLedger: null, lifecycleLedger: null },
  );
  inputs = productionInputReducer(inputs, { type: 'ACK', value: true });
  const frozenFrame = productionInputFrame(intake, inputs, emptyRelease, null, null, null);
  inputs = productionInputReducer(inputs, {
    type: 'FREEZE', intake, frame: frozenFrame, digest: digest(inputs.read.body),
    ledger: emptyRelease, issueLedger: null, executionLedger: null, lifecycleLedger: null,
  });
  if (!inputs.snapshots.length) return;
  put(`pln02-inputs:${order}`, inputs);
  const snapshot = inputs.snapshots[0];

  let simulation = initialProductionSimulation(snapshot.id);
  simulation = productionSimulationReducer(simulation, {
    type: 'COMMIT', snapshot, inputDigest: snapshot.inputDigest,
    result: simulateLocally(snapshot), canRead: true,
  });
  const candidate = simulation.results[0];

  let review = initialCandidateReview();
  const currentBody = inputs.read.body;
  const reviewContext = { snapshot, result: candidate, current: currentBody, canRead: true };
  const intent = reviewScope(snapshot, candidate);
  const sourceCanonical = canonicalInput(reviewCurrentSource(currentBody));
  review = candidateReviewReducer(review, {
    ...reviewContext, type: 'PREPARE',
    intentCanonical: canonicalInput(intent), sourceCanonical,
    intentDigest: digest(intent), sourceDigest: digest(reviewCurrentSource(currentBody)),
  });
  review = candidateReviewReducer(review, { ...reviewContext, type: 'ACTOR', value: 'supervisor' });
  review = candidateReviewReducer(review, { ...reviewContext, type: 'TEXT', key: 'opinion', value: '候选与当前来源核对一致，同意按原范围整单释放。' });
  review = candidateReviewReducer(review, { ...reviewContext, type: 'DECIDE', approved: true });
  put(`pln02-review:${order}`, review);

  const request = review.requests[0];
  let release = initialProductionRelease();
  const releaseContext = { snapshot, result: candidate, request, reviewPending: false, current: currentBody, productionSource: production, canRead: true };
  release = productionReleaseReducer(release, { type: 'READ', context: releaseContext });
  release = productionReleaseReducer(release, { type: 'ACK', value: true });
  release = productionReleaseReducer(release, {
    type: 'COMMIT', context: releaseContext, frame: releaseFrame(release, releaseContext),
    key: `${order}-SCHEDULE-RELEASE-1`, intentCanonical: canonicalInput(release.read.body.intent),
  });
  if (!release.releases.length) return;
  put(`pln02-release:${order}`, release);
  put(`pln02-simulation:${order}`, simulation);

  // pln03: warehouse accepts the released scope and issues all reserved raw
  // bars (recipient confirms custody), then the shop floor accepts its scope.
  const releasedProjection = () => readReleasedProduction({
    ...releasedInputs, releaseLedger: release, inputState: inputs, simulationState: simulation, reviewState: review,
  });
  let handoff = initialReleasedHandoff();
  const released = releasedProjection();
  handoff = releasedHandoffReducer(handoff, { type: 'READ', source: released });
  handoff = releasedHandoffReducer(handoff, { type: 'NOTE', value: '核对本单预留与三工序安排，接收仓储领料待办。' });
  handoff = releasedHandoffReducer(handoff, { type: 'ACK', value: true });
  handoff = releasedHandoffReducer(handoff, { type: 'ACCEPT', source: released });

  let issue = initialStagedIssue();
  const memberIds = [...released.reservations[0].physicalMemberIds];
  for (const [ids, note] of [
    [memberIds.slice(0, 30), '按本单挤压预留首次发料30根，陈领料逐根清点并当场受领。'],
    [memberIds.slice(30), '按本单挤压预留补发余下2根，陈领料清点受领。'],
  ]) {
    issue = stagedIssueReducer(issue, { type: 'SELECT_SET', ids });
    issue = stagedIssueReducer(issue, { type: 'NOTE', value: note });
    issue = stagedIssueReducer(issue, { type: 'CURRENT', role: 'recipient' });
    issue = stagedIssueReducer(issue, { type: 'READ', released, handoff });
    issue = stagedIssueReducer(issue, { type: 'ACCEPT', released, handoff });
    issue = stagedIssueReducer(issue, { type: 'CURRENT', role: 'warehouse' });
    issue = stagedIssueReducer(issue, { type: 'COMMIT', released, handoff });
  }
  if (issue.receipts.length !== 2) return;

  let shop = releasedHandoffReducer(handoff, { type: 'CURRENT', role: 'shop' });
  shop = releasedHandoffReducer(shop, { type: 'READ', source: released });
  shop = releasedHandoffReducer(shop, { type: 'NOTE', value: '核对本单三工序安排与资源片，接收现场准备待办。' });
  shop = releasedHandoffReducer(shop, { type: 'ACK', value: true });
  shop = releasedHandoffReducer(shop, { type: 'ACCEPT', source: released });
  put(`pln03-released-handoffs:${order}`, shop);
  put(`pln03-material-issues:${order}`, issue);

  // pln04/pln05: register the actual start of the first operation, then move
  // into production and finish the execution; remaining holds clear later.
  let start = initialSameOrderStart();
  const startContext = { released, handoff: shop, issueState: issue };
  start = sameOrderStartReducer(start, { type: 'READ', context: startContext });
  start = sameOrderStartReducer(start, { type: 'ACK', value: true });
  start = sameOrderStartReducer(start, { type: 'START', context: startContext });
  if (!start.receipts.length) return;
  put(`pln04-execution:${order}`, start);
  const startReceipt = start.receipts[0];

  let life = initialExecutionLifecycle();
  for (const eventKey of ['production', 'pause', 'observeWorker', 'resume', 'finish']) {
    life = executionLifecycleReducer(life, { type: 'SELECT', key: eventKey });
    life = executionLifecycleReducer(life, { type: 'READ', start: startReceipt });
    life = executionLifecycleReducer(life, { type: 'ACK', value: true });
    life = executionLifecycleReducer(life, { type: 'COMMIT', start: startReceipt });
  }
  put(`pln05-execution-lifecycle:${order}`, life);

  // pln06: publish the initial output plan for the extrusion operation.
  let outputPlan = initialOutputPlan();
  outputPlan = outputPlanReducer(outputPlan, { type: 'READ', production, start, life });
  outputPlan = outputPlanReducer(outputPlan, { type: 'ACK', value: true });
  outputPlan = outputPlanReducer(outputPlan, { type: 'COMMIT', production, start, life });
  put(`pln06-output-plan:${order}`, outputPlan);

  // pln07: submit the actual production report against the plan and execution.
  let report = initialSameOrderReport();
  const reportCtx = { production, outputState: outputPlan, released, handoff: shop, issueState: issue, start, life };
  report = sameOrderReportReducer(report, { type: 'READ', ctx: reportCtx });
  report = sameOrderReportReducer(report, { type: 'ACK', value: true });
  report = sameOrderReportReducer(report, { type: 'COMMIT', ctx: reportCtx });
  put(`pln07-actual-report:${order}`, report);

  // pln08: the remaining-material return workspace opens with its current
  // read already attempted along the accomplished report and issue receipts.
  let ret = initialSameOrderReturn();
  const returnCtx = { reportState: report, issueState: issue };
  ret = sameOrderReturnReducer(ret, { type: 'READ', ctx: returnCtx });
  put(`pln08-material-return:${order}`, ret);

  // pln09: create, validate, approve and open the process inspection task.
  let inspection = initialSameOrderInspection();
  const inspectionCtx = { reportState: report, issueState: issue };
  inspection = sameOrderInspectionReducer(inspection, { type: 'READ', ctx: inspectionCtx });
  inspection = sameOrderInspectionReducer(inspection, { type: 'ACK', value: true });
  inspection = sameOrderInspectionReducer(inspection, { type: 'CREATE', ctx: inspectionCtx });
  inspection = sameOrderInspectionReducer(inspection, { type: 'VALIDATE', ctx: inspectionCtx });
  inspection = sameOrderInspectionReducer(inspection, { type: 'CURRENT', role: 'approver' });
  inspection = sameOrderInspectionReducer(inspection, { type: 'APPROVE', ctx: inspectionCtx });
  inspection = sameOrderInspectionReducer(inspection, { type: 'CURRENT', role: 'executor' });
  inspection = sameOrderInspectionReducer(inspection, { type: 'ACK', value: true });
  inspection = sameOrderInspectionReducer(inspection, { type: 'OPEN', ctx: inspectionCtx });
  put(`pln09-inspection-task:${order}`, inspection);

  put('pln07-report-area:' + order, 'definition');
  put('inventory.source.mode.v1', 'same-order');
  put('quality.source.mode.v1', 'same-order');
  put('shop02-source-mode.v1', 'sameOrder');
  put('quality.sampling.source.mode.v1', 'same-order');
  put('quality.disposition.source.mode', 'independent');
}

// Deterministic finite-serial scheduling over the frozen snapshot's fixed
// rules — the same algorithm simulateProductionSnapshot applies, kept local so
// seeding stays synchronous. The digest was fixed at freeze time above.
function simulateLocally(snapshot) {
  const src = snapshot.sources, rules = src.simulationRules;
  const assignments = [];
  const windows = new Map();
  const start = Date.parse(src.horizon.start), limit = Date.parse(src.horizon.end);
  const completed = new Map();
  let setupTotal = 0;
  for (const op of src.operations) {
    const p = rules.profiles.find(x => x.nodeKey === op.nodeKey);
    const rate = BigInt(p.ratePerHour), quantity = BigInt(op.plannedQuantity.value);
    const duration = Number((quantity * 3600000n + rate - 1n) / rate) + p.setupMinutes * 60000;
    let cursor = Math.max(start, ...op.predecessorOperationIds.map(id => completed.get(id))) + p.waitAfterPredecessorMinutes * 60000;
    const ids = [p.primaryResourceId, ...p.auxiliaryResourceIds];
    const wins = [];
    for (const id of ids) {
      const r = src.resources.find(x => x.id === id);
      for (const w of [...r.bookings, ...r.holds, ...(windows.get(id) || [])]) {
        wins.push({ start: Date.parse(w.start), end: Date.parse(w.end) });
      }
      cursor = Math.max(cursor, Date.parse(r.calendarStart));
    }
    for (let n = 0; n <= wins.length; n++) {
      const conflicts = wins.filter(x => cursor < x.end && cursor + duration > x.start);
      if (!conflicts.length) break;
      cursor = Math.max(...conflicts.map(x => x.end));
    }
    const end = cursor + duration;
    completed.set(op.id, end);
    setupTotal += p.setupMinutes;
    assignments.push({
      workOperationId: op.id, nodeKey: op.nodeKey, name: op.name,
      quantity: JSON.parse(JSON.stringify(op.plannedQuantity)),
      primaryResourceId: p.primaryResourceId, resourceIds: ids,
      start: new Date(cursor).toISOString(), end: new Date(end).toISOString(),
      setupMinutes: p.setupMinutes, waitAfterPredecessorMinutes: p.waitAfterPredecessorMinutes,
      capabilityRevisionId: p.capabilityRevisionId,
      material: op.nodeKey === src.material.recipe.forNode
        ? { balanceId: src.material.balanceId, quantity: src.material.recipe.requiredQuantity, uom: src.material.uom }
        : null,
    });
    for (const id of ids) windows.set(id, [...(windows.get(id) || []), { start: cursor, end }]);
  }
  const finish = Math.max(...completed.values());
  const due = Date.parse(rules.dueAt);
  return {
    state: 'feasible', termination: 'finite_serial_solution', assignments, blockers: [],
    metrics: { predictedFinish: new Date(finish).toISOString(), lateMinutes: Math.max(0, Math.ceil((finish - due) / 60000)), setupMinutes: setupTotal, energyKwh: null, energyState: 'unavailable' },
    optimality: 'not_proven',
  };
}
