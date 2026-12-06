// @ts-nocheck — 视觉稿移植（八十五节）
import { readProductionOperations } from './productionRouteFacts';
// Projection of the producer's confirmed local receipt. This module performs no writes.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const positive = value => typeof value === 'string' && /^(?:0|[1-9][0-9]{0,13})(?:\.[0-9]{1,6})?$/.test(value) && BigInt(value.replace('.', '').replace(/^0+/, '') || '0') > 0n;
export function readProductionPlanIntake(source) {
  if (!source) return { status: 'missing' };
  if (source.permissions?.read !== true) return { status: 'restricted' };
  if (source.pending?.action === 'release') return { status: 'pending' };
  const release = source.released;
  if (!release) return { status: 'unreleased' };
  const result = release.result, scope = release.scopeBody;
  const receipt = source.history?.find(x => x.commandCode === 'production.releaseOrder' && x.idempotencyKey === release.idempotencyKey);
  const lines = scope?.sources, mappings = result?.sourceMappings;
  const invalid = () => ({ status: 'incomplete' });
  if (!receipt || !same(receipt.result, result) || !same(receipt.request, release.request) || result?.state !== 'released' || !result.productionOrderId || !scope?.draftId || result.sourceDraftId !== scope.draftId || release.request?.business?.payload?.draft?.id !== scope.draftId) return invalid();
  if (!Array.isArray(lines) || !lines.length || !Array.isArray(mappings) || result.sourceMappingCount !== mappings.length || mappings.length !== lines.length || !/^[a-f0-9]{64}$/.test(result.sourceSnapshotDigest || '')) return invalid();
  const seenKeys = new Set(), seenOrigins = new Set(), seenDraftLines = new Set(), allocations = new Map(), rows = [];
  for (const m of mappings) {
    const matches = lines.filter(x => x.clientLineKey === m.clientLineKey);
    if (matches.length !== 1 || seenKeys.has(m.clientLineKey) || !m.sourceOriginId || seenOrigins.has(m.sourceOriginId) || !m.sourceDraftLineId || seenDraftLines.has(m.sourceDraftLineId)) return invalid();
    const line = matches[0];
    if (!['sales_order', 'stock'].includes(m.sourceKind) || line.sourceKind !== m.sourceKind || !same(line.quantity, m.sourceQuantity) || !positive(m.sourceQuantity?.value) || !m.sourceQuantity?.uomId) return invalid();
    if (m.sourceKind === 'sales_order') {
      if (!line.salesOrderLine?.id || typeof m.orderAllocationId !== 'string' || !m.orderAllocationId || line.stockIntent) return invalid();
      const prior = allocations.get(line.salesOrderLine.id);
      if (prior && prior !== m.orderAllocationId) return invalid();
      allocations.set(line.salesOrderLine.id, m.orderAllocationId);
    } else if (m.orderAllocationId !== null || line.salesOrderLine || line.stockIntent?.purpose !== 'inventory_buffer' || !line.stockIntent?.reason?.trim()) return invalid();
    seenKeys.add(m.clientLineKey); seenOrigins.add(m.sourceOriginId); seenDraftLines.add(m.sourceDraftLineId);
    rows.push({ key: m.clientLineKey, kind: m.sourceKind, quantity: { ...m.sourceQuantity }, originId: m.sourceOriginId, sourceDraftLineId: m.sourceDraftLineId, orderAllocationId: m.orderAllocationId, orderLineId: line.salesOrderLine?.id ?? null, stockReason: line.stockIntent?.reason ?? null });
  }
  const intake = { status: 'confirmed', productionOrderId: result.productionOrderId, sourceDraftId: result.sourceDraftId, draftRevisionId: scope.draftRevisionId, receiptId: receipt.id, releaseKey: release.idempotencyKey, releasedAt: receipt.completedAt, sourceSnapshotDigest: result.sourceSnapshotDigest, engineering: { site: scope.site, item: scope.item, spec: scope.specRevision, route: scope.routeRevision, bom: scope.bomRevision }, rows };
  return {...intake, production:readProductionOperations(release.productionFacts,intake)};
}
