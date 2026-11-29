import { describe, expect, it, vi } from 'vitest';
import {
  validateDraftInput,
  validateRetirementInput,
  type MasterImportApi,
  type MasterImportRow,
} from './masterImports.js';

function makeRow(overrides: Partial<MasterImportRow> = {}): MasterImportRow {
  return {
    id: 'b1',
    batchNo: 'BATCH-001',
    masterType: 'department',
    source: 'ERP',
    rowCount: 10,
    status: 'draft',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(seed: MasterImportRow[] = []): MasterImportApi {
  const rows = [...seed];
  return {
    list: vi.fn(async () => rows.map((r) => ({ ...r }))),
    createDraft: vi.fn(async (input) => {
      const created = makeRow({
        id: `b${rows.length + 1}`,
        batchNo: `BATCH-${String(rows.length + 1).padStart(3, '0')}`,
        masterType: input.masterType,
        source: input.source,
        rowCount: input.rowCount,
        status: 'draft',
      });
      rows.push(created);
      return { ...created };
    }),
    applyRetirement: vi.fn(async (input) => {
      const idx = rows.findIndex((r) => r.id === input.id);
      if (idx < 0) {
        throw new Error('E_NOT_FOUND');
      }
      const updated: MasterImportRow = { ...rows[idx], status: 'retired' };
      rows[idx] = updated;
      return { ...updated };
    }),
  };
}

describe('masterImports validation', () => {
  it('accepts valid draft input', () => {
    expect(validateDraftInput({ masterType: 'department', source: 'ERP', rowCount: 5 })).toBeNull();
  });

  it('rejects invalid draft input', () => {
    expect(validateDraftInput({ masterType: 'unknown', source: 'ERP', rowCount: 5 })).toBe('E_INVALID_MASTER_TYPE');
    expect(validateDraftInput({ masterType: 'department', source: '  ', rowCount: 5 })).toBe('E_INVALID_SOURCE');
    expect(validateDraftInput({ masterType: 'department', source: 'ERP', rowCount: 0 })).toBe('E_INVALID_ROW_COUNT');
  });

  it('rejects invalid retirement input', () => {
    expect(validateRetirementInput({ id: '', reason: 'valid reason' })).toBe('E_INVALID_ID');
    expect(validateRetirementInput({ id: 'b1', reason: 'no' })).toBe('E_INVALID_REASON');
    expect(validateRetirementInput({ id: 'b1', reason: 'valid reason' })).toBeNull();
  });
});

describe('masterImports api flow', () => {
  it('lists, creates draft and applies retirement', async () => {
    const api = makeApi([makeRow()]);
    const initial = await api.list();
    expect(initial).toHaveLength(1);

    const created = await api.createDraft({ masterType: 'supplier', source: 'CSV', rowCount: 3 });
    expect(created.masterType).toBe('supplier');
    expect(created.status).toBe('draft');

    const retired = await api.applyRetirement({ id: created.id, reason: 'duplicated batch' });
    expect(retired.status).toBe('retired');

    const after = await api.list();
    expect(after).toHaveLength(2);
    expect(after.find((r) => r.id === created.id)?.status).toBe('retired');
  });

  it('rejects retirement for unknown batch', async () => {
    const api = makeApi();
    await expect(api.applyRetirement({ id: 'missing', reason: 'valid reason' })).rejects.toThrow('E_NOT_FOUND');
  });

  it('is idempotent for repeated retirement of same batch', async () => {
    const api = makeApi([makeRow({ status: 'applied' })]);
    const first = await api.applyRetirement({ id: 'b1', reason: 'policy change' });
    const second = await api.applyRetirement({ id: 'b1', reason: 'policy change' });
    expect(first.status).toBe('retired');
    expect(second.status).toBe('retired');
    expect(second.id).toBe(first.id);
    const rows = await api.list();
    expect(rows.filter((r) => r.id === 'b1')).toHaveLength(1);
  });
});
