// @ts-nocheck — 视觉稿通用件移植（八十五节）
// Internal prototype read adapter, not an adopted MES read API or a changed R.
// Read the actual PLN04 writer history. Never derive child IDs from counts or reopenId.
import { canonical, intent, approvalDocuments, tasks } from '../../pages/d/productionRemainder/remainderModel.js';
export function readRecoveryHandoff(c) {
  const fail = () => ({ ok: false, message: '同一恢复提交的完整明细尚不可读取，请返回原任务核对；没有生成后续排程事实。' });
  if (!c || c.id !== 'reopen' || !c.completed || c.unknown || c.history?.length !== 1) return fail();
  const e = c.history[0], r = e?.result, p = e?.postReadProjection, o = e?.original;
  if (!c.assignment || !c.closure || !c.oldIntent || !c.form || !p?.assignment || !p.closure?.capacity ||
      !o?.assignment || !o.closure?.capacity || !o.actionSnapshot || !o.oldIntent || !o.source || !r) return fail();
  const sourceCase = { ...c, assignment: o.assignment, source: o.source, closure: o.closure,
    actionSnapshot: o.actionSnapshot, oldIntent: o.oldIntent };
  if (e.idempotencyKey !== 'DEMO-PRODUCTION-REMAINDER-reopen-01' ||
      r.reopenId !== 'DEMO-REOPEN-reopen' ||
      canonical(e.input) !== canonical(intent(sourceCase, tasks.find(t => t.id === 'reopen'))) ||
      canonical(e.approval) !== canonical(approvalDocuments.reopen) ||
      canonical(e.approval.intent) !== canonical(e.input) ||
      canonical(c.oldIntent) !== canonical(o.oldIntent)) return fail();
  if (e.command !== 'schedule.reopen' || !e.approval || e.approval.status !== 'approved' ||
      !r?.reopenId || !r.actionSnapshotId || r.actionSnapshotId !== o?.actionSnapshot?.id ||
      p?.assignment?.id !== o?.assignment?.id || p?.closure?.itemId !== o?.closure?.itemId ||
      p.assignment.workOperationId !== o.assignment.workOperationId ||
      p.assignment.closed !== o.assignment.closed || p.balance?.remaining_qty !== '30' ||
      p.assignment.id !== c.assignment.id || p.closure.itemId !== c.closure.itemId ||
      r.intentCount !== 1 || r.capacityCount !== 1 || p.newIntents?.length !== 1) return fail();
  const line = p.newIntents[0];
  if (!line?.id || !line.capacityId || line.closureItemId !== o.closure.itemId ||
      line.workOperationId !== o.assignment.workOperationId || line.uom !== o.assignment.uom ||
      line.quantity !== '5' || line.used !== '0' || line.capacityVersion !== '1' ||
      canonical(c.newIntents?.[0]) !== canonical(line) ||
      p.closure.reopenedQuantity !== '10' || p.closure.capacity.version !== '5') return fail();
  return { ok: true, value: structuredClone({
    origin: { command: e.command, idempotencyKey: e.idempotencyKey, result: r,
      assignmentId: p.assignment.id, closureItemId: p.closure.itemId,
      actionSnapshotId: r.actionSnapshotId },
    line: { ...line, reopenId: r.reopenId },
    capacity: { id: line.capacityId, expectedVersion: line.capacityVersion, quantity: line.quantity, used: line.used },
    oldBalance: p.balance, oldAssignment: p.assignment, originalClosure: p.closure,
    priorIntent: c.oldIntent,
    source: { kind: 'same_writer_postReadProjection', public511Sufficient: false,
      note: '按同一writer的原提交/原关闭核对后读取，未向原R追加明细。' },
  }) };
}
