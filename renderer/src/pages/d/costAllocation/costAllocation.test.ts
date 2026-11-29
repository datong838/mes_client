import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  confirmDraft,
  formatAmount,
  formatRatio,
  loadDraft,
  sumLines,
  validateDraftPayload,
  validateProjectCode,
  type CostAllocationDraft,
  type HttpClientLike,
} from './costAllocation.js';

function makeDraft(overrides: Partial<CostAllocationDraft> = {}): CostAllocationDraft {
  return {
    draftId: 'D-001',
    projectCode: 'PRJ-001',
    projectName: '示例项目',
    currency: 'CNY',
    totalAmount: 300,
    status: 'DRAFT',
    updatedAt: '2024-01-01T00:00:00Z',
    lines: [
      {
        id: 'L1',
        materialCode: 'M-001',
        materialName: '钢材',
        quantity: 10,
        unitPrice: 10,
        amount: 100,
        allocationTarget: '主体工程',
        allocationRatio: 0.5,
      },
      {
        id: 'L2',
        materialCode: 'M-002',
        materialName: '水泥',
        quantity: 20,
        unitPrice: 10,
        amount: 200,
        allocationTarget: '附属工程',
        allocationRatio: 0.5,
      },
    ],
    ...overrides,
  };
}

function makeClient(overrides: Partial<HttpClientLike> = {}): HttpClientLike {
  return {
    get: vi.fn(async () => makeDraft()),
    post: vi.fn(async () => ({ ok: true })),
    ...overrides,
  } as unknown as HttpClientLike;
}

describe('validateProjectCode', () => {
  it('接受合法项目编码', () => {
    expect(validateProjectCode('PRJ-001').ok).toBe(true);
  });

  it('拒绝空编码', () => {
    const r = validateProjectCode('');
    expect(r.ok).toBe(false);
    expect(r.errors[0]).toContain('E_INVALID_PROJECT_CODE');
  });

  it('拒绝非法字符编码', () => {
    const r = validateProjectCode('项目 001!');
    expect(r.ok).toBe(false);
  });
});

describe('validateDraftPayload', () => {
  it('接受合法草稿', () => {
    expect(validateDraftPayload(makeDraft()).ok).toBe(true);
  });

  it('拒绝非对象', () => {
    expect(validateDraftPayload(null).ok).toBe(false);
  });

  it('拒绝缺少 lines 的草稿', () => {
    const bad = { ...makeDraft(), lines: undefined };
    expect(validateDraftPayload(bad).ok).toBe(false);
  });
});

describe('loadDraft', () => {
  it('正常路径返回 ready 状态', async () => {
    const client = makeClient();
    const result = await loadDraft(client, 'PRJ-001');
    expect(result.state.kind).toBe('ready');
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法返回错误码', async () => {
    const client = makeClient();
    const result = await loadDraft(client, '');
    expect(result.state.kind).toBe('error');
    if (result.state.kind === 'error') {
      expect(result.state.error.code).toBe('E_INVALID_PROJECT_CODE');
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复加载保持幂等（多次调用结果一致）', async () => {
    const client = makeClient();
    const first = await loadDraft(client, 'PRJ-001');
    const second = await loadDraft(client, 'PRJ-001');
    expect(first.state.kind).toBe('ready');
    expect(second.state.kind).toBe('ready');
    if (first.state.kind === 'ready' && second.state.kind === 'ready') {
      expect(first.state.draft.draftId).toBe(second.state.draft.draftId);
    }
  });
});

describe('confirmDraft', () => {
  it('正常路径提交一次', async () => {
    const client = makeClient();
    const submitted = new Set<string>();
    const result = await confirmDraft(client, makeDraft(), submitted);
    expect(result.ok).toBe(true);
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法（已确认草稿）不重复提交', async () => {
    const client = makeClient();
    const submitted = new Set<string>();
    const result = await confirmDraft(client, makeDraft({ status: 'CONFIRMED' }), submitted);
    expect(result.ok).toBe(true);
    expect(result.duplicated).toBe(true);
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交幂等：第二次不再调用 API', async () => {
    const client = makeClient();
    const submitted = new Set<string>();
    const draft = makeDraft();
    const first = await confirmDraft(client, draft, submitted);
    const second = await confirmDraft(client, draft, submitted);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.duplicated).toBe(true);
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});

describe('helpers', () => {
  it('buildIdempotencyKey 稳定', () => {
    expect(buildIdempotencyKey('PRJ-001', 'D-001')).toBe('costAllocation:PRJ-001:D-001');
  });

  it('formatAmount 处理非法值', () => {
    expect(formatAmount(Number.NaN, 'CNY')).toBe('-');
    expect(formatAmount(12.345, 'CNY')).toBe('CNY 12.35');
  });

  it('formatRatio 与 sumLines 正确', () => {
    expect(formatRatio(0.5)).toBe('50.0%');
    expect(sumLines(makeDraft().lines)).toBe(300);
  });
});
