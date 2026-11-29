import { describe, expect, it, vi } from 'vitest';
import {
  computeLineDiffs,
  EngineeringChangePreviewError,
  loadPreview,
  validateRevisionId,
  type BomRevision,
  type EngineeringChangePreviewApi,
} from './engineeringChangePreview.js';

function makeRevision(
  revisionId: string,
  lines: Array<{ partNo: string; partName: string; spec: string; quantity: number; unit?: string }>,
): BomRevision {
  return {
    revisionId,
    revisionCode: revisionId,
    productCode: 'P-001',
    productName: '测试产品',
    status: 'RELEASED',
    effectiveDate: '2024-01-01',
    lines: lines.map((l, idx) => ({
      lineId: `${revisionId}-${idx}`,
      partNo: l.partNo,
      partName: l.partName,
      spec: l.spec,
      quantity: l.quantity,
      unit: l.unit ?? 'PCS',
    })),
  };
}

function makeApi(map: Record<string, BomRevision>): EngineeringChangePreviewApi {
  return {
    getBomRevision: vi.fn(async (revisionId: string) => {
      const rev = map[revisionId];
      if (!rev) {
        throw new EngineeringChangePreviewError('E_NOT_FOUND', `revision ${revisionId} not found`);
      }
      return rev;
    }),
  };
}

describe('validateRevisionId', () => {
  it('接受合法非空字符串并去除空白', () => {
    expect(validateRevisionId('  REV-A  ', 'baseRevisionId')).toBe('REV-A');
  });

  it('拒绝空字符串', () => {
    expect(() => validateRevisionId('   ', 'baseRevisionId')).toThrowError(
      EngineeringChangePreviewError,
    );
  });

  it('拒绝非字符串类型', () => {
    expect(() => validateRevisionId(123, 'targetRevisionId')).toThrowError(/targetRevisionId/);
  });
});

describe('computeLineDiffs', () => {
  it('正确识别新增/删除/变更/未变', () => {
    const base = makeRevision('REV-A', [
      { partNo: 'P1', partName: '零件1', spec: 'S1', quantity: 1 },
      { partNo: 'P2', partName: '零件2', spec: 'S2', quantity: 2 },
      { partNo: 'P3', partName: '零件3', spec: 'S3', quantity: 3 },
    ]);
    const target = makeRevision('REV-B', [
      { partNo: 'P1', partName: '零件1', spec: 'S1', quantity: 1 },
      { partNo: 'P2', partName: '零件2', spec: 'S2-NEW', quantity: 2 },
      { partNo: 'P4', partName: '零件4', spec: 'S4', quantity: 4 },
    ]);
    const diffs = computeLineDiffs(base, target);
    const byPart = new Map(diffs.map((d) => [d.partNo, d]));
    expect(byPart.get('P1')?.kind).toBe('UNCHANGED');
    expect(byPart.get('P2')?.kind).toBe('MODIFIED');
    expect(byPart.get('P3')?.kind).toBe('REMOVED');
    expect(byPart.get('P4')?.kind).toBe('ADDED');
    expect(diffs.map((d) => d.partNo)).toEqual(['P1', 'P2', 'P3', 'P4']);
  });

  it('数量变化也视为变更', () => {
    const base = makeRevision('REV-A', [{ partNo: 'P1', partName: '零件1', spec: 'S1', quantity: 1 }]);
    const target = makeRevision('REV-B', [{ partNo: 'P1', partName: '零件1', spec: 'S1', quantity: 5 }]);
    const diffs = computeLineDiffs(base, target);
    expect(diffs).toHaveLength(1);
    expect(diffs[0]?.kind).toBe('MODIFIED');
    expect(diffs[0]?.baseQuantity).toBe(1);
    expect(diffs[0]?.targetQuantity).toBe(5);
  });

  it('空版本对比返回空差异', () => {
    const base = makeRevision('REV-A', []);
    const target = makeRevision('REV-B', []);
    expect(computeLineDiffs(base, target)).toEqual([]);
  });
});

describe('loadPreview', () => {
  it('正常路径返回基准、目标与差异', async () => {
    const api = makeApi({
      'REV-A': makeRevision('REV-A', [{ partNo: 'P1', partName: '零件1', spec: 'S1', quantity: 1 }]),
      'REV-B': makeRevision('REV-B', [{ partNo: 'P1', partName: '零件1', spec: 'S1', quantity: 2 }]),
    });
    const result = await loadPreview(api, 'REV-A', 'REV-B');
    expect(result.base.revisionId).toBe('REV-A');
    expect(result.target.revisionId).toBe('REV-B');
    expect(result.diffs).toHaveLength(1);
    expect(result.diffs[0]?.kind).toBe('MODIFIED');
    expect(api.getBomRevision).toHaveBeenCalledTimes(2);
  });

  it('参数非法时抛出 E_INVALID_ARGUMENT', async () => {
    const api = makeApi({});
    await expect(loadPreview(api, '', 'REV-B')).rejects.toMatchObject({
      code: 'E_INVALID_ARGUMENT',
    });
    expect(api.getBomRevision).not.toHaveBeenCalled();
  });

  it('重复提交相同版本时幂等拒绝 E_SAME_REVISION', async () => {
    const api = makeApi({
      'REV-A': makeRevision('REV-A', [{ partNo: 'P1', partName: '零件1', spec: 'S1', quantity: 1 }]),
    });
    await expect(loadPreview(api, 'REV-A', 'REV-A')).rejects.toMatchObject({
      code: 'E_SAME_REVISION',
    });
    await expect(loadPreview(api, 'REV-A', 'REV-A')).rejects.toMatchObject({
      code: 'E_SAME_REVISION',
    });
    expect(api.getBomRevision).not.toHaveBeenCalled();
  });
});
