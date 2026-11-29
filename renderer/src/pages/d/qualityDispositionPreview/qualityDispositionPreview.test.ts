import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  actionLabel,
  formatConfidence,
  loadDispositionPreview,
  validateCaseId,
  type QualityDispositionPreviewResponse,
  type TypedHttpClient,
} from './qualityDispositionPreview.js';

function makeClient(response: unknown): TypedHttpClient {
  return {
    get: vi.fn(async () => response),
  } as unknown as TypedHttpClient;
}

const validResponse: QualityDispositionPreviewResponse = {
  caseId: 'QC-2024-0001',
  suggestions: [
    {
      id: 's1',
      caseId: 'QC-2024-0001',
      action: 'rework',
      reason: '尺寸超差可返工修复',
      confidence: 0.82,
      createdAt: '2024-05-01T08:00:00Z',
    },
  ],
};

describe('validateCaseId', () => {
  it('接受合法 caseId', () => {
    expect(validateCaseId('QC-2024_0001')).toEqual({ ok: true });
  });

  it('拒绝非法 caseId（空串/非法字符/非字符串）', () => {
    expect(validateCaseId('').ok).toBe(false);
    expect(validateCaseId('bad id!').code).toBe(ERROR_CODES.INVALID_CASE_ID);
    expect(validateCaseId(123).ok).toBe(false);
  });

  it('重复校验同一 caseId 结果稳定（幂等）', () => {
    const first = validateCaseId('QC-1');
    const second = validateCaseId('QC-1');
    expect(first).toEqual(second);
  });
});

describe('loadDispositionPreview', () => {
  it('正常路径：返回校验后的数据', async () => {
    const client = makeClient(validResponse);
    const result = await loadDispositionPreview(client, 'QC-2024-0001');
    expect(result.ok).toBe(true);
    expect(result.data?.suggestions).toHaveLength(1);
    expect(client.get).toHaveBeenCalledWith('/tnet/quality/disposition-preview', {
      caseId: 'QC-2024-0001',
    });
  });

  it('参数非法：不调用 API 并返回错误码', async () => {
    const client = makeClient(validResponse);
    const result = await loadDispositionPreview(client, '   ');
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ERROR_CODES.INVALID_CASE_ID);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参多次调用结果一致', async () => {
    const client = makeClient(validResponse);
    const first = await loadDispositionPreview(client, 'QC-2024-0001');
    const second = await loadDispositionPreview(client, 'QC-2024-0001');
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('响应结构非法：返回 INVALID_RESPONSE', async () => {
    const client = makeClient({ caseId: 'QC-1', suggestions: [{ id: 1 }] });
    const result = await loadDispositionPreview(client, 'QC-1');
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ERROR_CODES.INVALID_RESPONSE);
  });
});

describe('展示辅助', () => {
  it('actionLabel 映射已知动作', () => {
    expect(actionLabel('accept')).toBe('接收');
    expect(actionLabel('scrap')).toBe('报废');
  });

  it('formatConfidence 边界处理', () => {
    expect(formatConfidence(0.826)).toBe('83%');
    expect(formatConfidence(-1)).toBe('0%');
    expect(formatConfidence(2)).toBe('100%');
  });

  it('formatConfidence 幂等', () => {
    expect(formatConfidence(0.5)).toBe(formatConfidence(0.5));
  });
});
