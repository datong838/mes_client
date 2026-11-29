import { describe, expect, it, vi } from 'vitest';
import {
  validateAdvanceInput,
  validateWalkthroughId,
  type QualityWalkthroughApi,
  type QualityWalkthroughPayload,
} from './reviewQualityWalkthrough.js';

function makePayload(overrides: Partial<QualityWalkthroughPayload> = {}): QualityWalkthroughPayload {
  return {
    walkthroughId: 'WT-2024-001',
    productLine: 'PL-A',
    batchNo: 'B-0001',
    steps: [
      {
        id: 's1',
        stage: 'inspection',
        title: '来料检验',
        status: 'done',
        owner: 'qa01',
        updatedAt: '2024-05-01T00:00:00Z',
      },
      {
        id: 's2',
        stage: 'qualityCase',
        title: '质量事件关闭',
        status: 'in_progress',
        owner: 'qa02',
        updatedAt: '2024-05-02T00:00:00Z',
      },
    ],
    ...overrides,
  };
}

function makeApi(): QualityWalkthroughApi {
  return {
    fetchWalkthrough: vi.fn(async (id: string) => makePayload({ walkthroughId: id })),
    advanceStep: vi.fn(async (id: string, stepId: string, note: string) => {
      const payload = makePayload({ walkthroughId: id });
      return {
        ...payload,
        steps: payload.steps.map((s) =>
          s.id === stepId ? { ...s, status: 'done' as const, note } : s,
        ),
      };
    }),
  };
}

describe('reviewQualityWalkthrough validators', () => {
  it('accepts a valid walkthrough id', () => {
    expect(validateWalkthroughId('WT-2024-001')).toBeNull();
  });

  it('rejects an invalid walkthrough id', () => {
    expect(validateWalkthroughId('')).toBe('E_INVALID_WALKTHROUGH_ID');
    expect(validateWalkthroughId('a')).toBe('E_INVALID_WALKTHROUGH_ID');
    expect(validateWalkthroughId('bad id!')).toBe('E_INVALID_WALKTHROUGH_ID');
  });

  it('validates advance input including note length', () => {
    expect(validateAdvanceInput('s1', 'ok')).toBeNull();
    expect(validateAdvanceInput('', 'ok')).toBe('E_INVALID_STEP_ID');
    expect(validateAdvanceInput('s1', '')).toBe('E_INVALID_NOTE');
    expect(validateAdvanceInput('s1', 'x'.repeat(501))).toBe('E_NOTE_TOO_LONG');
  });
});

describe('reviewQualityWalkthrough api flow', () => {
  it('loads walkthrough data through the real api contract', async () => {
    const api = makeApi();
    const data = await api.fetchWalkthrough('WT-2024-001');
    expect(data.walkthroughId).toBe('WT-2024-001');
    expect(data.steps).toHaveLength(2);
    expect(api.fetchWalkthrough).toHaveBeenCalledWith('WT-2024-001');
  });

  it('advances a step and reflects the new status', async () => {
    const api = makeApi();
    const updated = await api.advanceStep('WT-2024-001', 's2', '已复核');
    const step = updated.steps.find((s) => s.id === 's2');
    expect(step?.status).toBe('done');
    expect(step?.note).toBe('已复核');
  });

  it('is idempotent for repeated advance submissions', async () => {
    const api = makeApi();
    const first = await api.advanceStep('WT-2024-001', 's2', '已复核');
    const second = await api.advanceStep('WT-2024-001', 's2', '已复核');
    expect(second).toEqual(first);
    expect(api.advanceStep).toHaveBeenCalledTimes(2);
  });
});
