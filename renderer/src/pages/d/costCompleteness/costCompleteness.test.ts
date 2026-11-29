import { describe, expect, it, vi } from 'vitest';
import {
  normalizeResponse,
  validateDraftId,
  type CostCompletenessApi,
  type CostCompletenessResponse,
} from './costCompleteness.js';

function makeResponse(
  overrides: Partial<CostCompletenessResponse> = {},
): CostCompletenessResponse {
  return {
    draftId: 'draft-001',
    checkedAt: '2024-01-01T00:00:00.000Z',
    sources: [
      { source: 'labor', label: '人工', expected: 10, received: 10, missing: 0, complete: true },
      { source: 'material', label: '材料', expected: 5, received: 3, missing: 2, complete: false },
    ],
    overallComplete: false,
    ...overrides,
  };
}

describe('validateDraftId', () => {
  it('接受合法草稿编号', () => {
    expect(validateDraftId('draft-001')).toBeNull();
    expect(validateDraftId('A_b-9')).toBeNull();
  });

  it('拒绝空值与非法字符', () => {
    expect(validateDraftId('')).toBe('E_INVALID_DRAFT_ID');
    expect(validateDraftId('   ')).toBe('E_INVALID_DRAFT_ID');
    expect(validateDraftId('bad id!')).toBe('E_INVALID_DRAFT_ID');
    expect(validateDraftId('x'.repeat(65))).toBe('E_INVALID_DRAFT_ID');
  });
});

describe('normalizeResponse', () => {
  it('正常路径：重算缺失与整体完整性', () => {
    const result = normalizeResponse(makeResponse());
    expect(result.sources).toHaveLength(2);
    expect(result.sources[0]).toMatchObject({ source: 'labor', missing: 0, complete: true });
    expect(result.sources[1]).toMatchObject({ source: 'material', missing: 2, complete: false });
    expect(result.overallComplete).toBe(false);
  });

  it('参数非法：缺失字段被兜底为 0 且不完整', () => {
    const result = normalizeResponse(
      makeResponse({
        sources: [
          {
            source: 'equipment',
            label: '',
            expected: Number.NaN,
            received: Number.POSITIVE_INFINITY,
            missing: 0,
            complete: true,
          },
        ],
      }),
    );
    expect(result.sources[0].label).toBe('设备');
    expect(result.sources[0].expected).toBe(0);
    expect(result.sources[0].received).toBe(0);
    expect(result.sources[0].complete).toBe(false);
    expect(result.overallComplete).toBe(false);
  });

  it('重复提交（幂等）：同一响应多次归一化结果一致', () => {
    const raw = makeResponse();
    const a = normalizeResponse(raw);
    const b = normalizeResponse(raw);
    expect(b).toEqual(a);
  });
});

describe('CostCompletenessApi 契约', () => {
  it('正常路径：API 返回数据可被归一化', async () => {
    const api: CostCompletenessApi = {
      getCostCompleteness: vi.fn(async (draftId: string) =>
        makeResponse({ draftId }),
      ),
    };
    const raw = await api.getCostCompleteness('draft-001');
    const result = normalizeResponse(raw);
    expect(result.draftId).toBe('draft-001');
    expect(result.sources).toHaveLength(2);
  });

  it('参数非法：API 抛错时错误码可被识别', async () => {
    const api: CostCompletenessApi = {
      getCostCompleteness: vi.fn(async () => {
        const err = new Error('draft not found') as Error & { code: string };
        err.code = 'E_DRAFT_NOT_FOUND';
        throw err;
      }),
    };
    await expect(api.getCostCompleteness('draft-404')).rejects.toMatchObject({
      code: 'E_DRAFT_NOT_FOUND',
    });
  });

  it('重复提交（幂等）：相同 draftId 多次调用返回一致结果', async () => {
    const api: CostCompletenessApi = {
      getCostCompleteness: vi.fn(async (draftId: string) =>
        makeResponse({ draftId }),
      ),
    };
    const first = normalizeResponse(await api.getCostCompleteness('draft-001'));
    const second = normalizeResponse(await api.getCostCompleteness('draft-001'));
    expect(second).toEqual(first);
    expect(api.getCostCompleteness).toHaveBeenCalledTimes(2);
  });
});
