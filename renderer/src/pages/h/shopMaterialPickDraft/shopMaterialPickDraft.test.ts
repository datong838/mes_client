import { describe, expect, it, vi } from 'vitest';
import {
  buildDraftPayload,
  createDraftRepo,
  ErrorCodes,
  ledgerSourceLabel,
  ledgerStatusLabel,
  mergeDraftLine,
  submitDraft,
  validateDraftInput,
  type DraftInput,
  type DraftRepo,
  type HttpClient,
  type MaterialPickDraft,
  type SubmitState,
} from './shopMaterialPickDraft.js';

function makeInput(overrides: Partial<DraftInput> = {}): DraftInput {
  return {
    draftId: 'draft-001',
    workOrderNo: 'WO-2024-0001',
    picker: '张三',
    lines: [{ materialCode: 'M-001', materialName: '螺丝', quantity: 10, unit: 'PCS' }],
    ...overrides,
  };
}

function makeRepo(overrides: Partial<DraftRepo> = {}): DraftRepo {
  return {
    fetchDraft: vi.fn(async (draftId: string): Promise<MaterialPickDraft> => ({
      draftId,
      workOrderNo: 'WO-2024-0001',
      picker: '张三',
      lines: [],
      status: 'DRAFT',
      updatedAt: new Date().toISOString(),
    })),
    saveDraft: vi.fn(async (draft: MaterialPickDraft): Promise<MaterialPickDraft> => draft),
    submitDraft: vi.fn(async (draft: MaterialPickDraft): Promise<MaterialPickDraft> => ({
      ...draft,
      status: 'SUBMITTED',
    })),
    ...overrides,
  } as unknown as DraftRepo;
}

describe('shopMaterialPickDraft - 正常路径', () => {
  it('校验通过并成功提交草稿', async () => {
    const repo = makeRepo();
    const state: SubmitState = { submitted: false, draft: null };
    const result = await submitDraft(repo, makeInput(), state);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.draftId).toBe('draft-001');
      expect(result.data.status).toBe('SUBMITTED');
    }
    expect(state.submitted).toBe(true);
    expect(repo.submitDraft).toHaveBeenCalledTimes(1);
  });

  it('buildDraftPayload 生成合法草稿结构', () => {
    const payload = buildDraftPayload(makeInput(), '2024-01-01T00:00:00.000Z');
    expect(payload.status).toBe('DRAFT');
    expect(payload.updatedAt).toBe('2024-01-01T00:00:00.000Z');
    expect(payload.lines).toHaveLength(1);
    expect(payload.lines[0]!.materialCode).toBe('M-001');
  });

  it('mergeDraftLine 对同物料累加数量', () => {
    const merged = mergeDraftLine(
      [{ materialCode: 'M-001', materialName: '螺丝', quantity: 5, unit: 'PCS' }],
      { materialCode: 'M-001', materialName: '螺丝', quantity: 3, unit: 'PCS' },
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]!.quantity).toBe(8);
  });
});

describe('shopMaterialPickDraft - 参数非法', () => {
  it('工单号为空返回 INVALID_WORK_ORDER', async () => {
    const repo = makeRepo();
    const state: SubmitState = { submitted: false, draft: null };
    const result = await submitDraft(repo, makeInput({ workOrderNo: '   ' }), state);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.INVALID_WORK_ORDER);
    }
    expect(repo.submitDraft).not.toHaveBeenCalled();
  });

  it('明细为空返回 EMPTY_LINES', () => {
    const err = validateDraftInput(makeInput({ lines: [] }));
    expect(err).not.toBeNull();
    expect(err!.code).toBe(ErrorCodes.EMPTY_LINES);
  });

  it('数量非正返回 INVALID_LINE', () => {
    const err = validateDraftInput(
      makeInput({ lines: [{ materialCode: 'M-001', materialName: '螺丝', quantity: 0, unit: 'PCS' }] }),
    );
    expect(err).not.toBeNull();
    expect(err!.code).toBe(ErrorCodes.INVALID_LINE);
  });
});

describe('shopMaterialPickDraft - 重复提交幂等', () => {
  it('第二次提交同一草稿返回 DUPLICATE_SUBMIT', async () => {
    const repo = makeRepo();
    const state: SubmitState = { submitted: false, draft: null };
    const first = await submitDraft(repo, makeInput(), state);
    expect(first.ok).toBe(true);
    const second = await submitDraft(repo, makeInput(), state);
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe(ErrorCodes.DUPLICATE_SUBMIT);
    }
    expect(repo.submitDraft).toHaveBeenCalledTimes(1);
  });

  it('repo 抛错时返回 NETWORK 错误码', async () => {
    const repo = makeRepo({
      submitDraft: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const state: SubmitState = { submitted: false, draft: null };
    const result = await submitDraft(repo, makeInput(), state);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCodes.NETWORK);
    }
    expect(state.submitted).toBe(false);
  });

  it('createDraftRepo 通过 HttpClient 调用真 API 路径', async () => {
    const client: HttpClient = {
      get: vi.fn(async () => ({}) as MaterialPickDraft),
      post: vi.fn(async () => ({}) as MaterialPickDraft),
    } as unknown as HttpClient;
    const repo = createDraftRepo(client);
    await repo.fetchDraft('draft-001');
    await repo.submitDraft(buildDraftPayload(makeInput()));
    expect(client.get).toHaveBeenCalledWith('/api/tnet/shop-material-pick-drafts/draft-001');
    expect(client.post).toHaveBeenCalledWith(
      '/api/tnet/shop-material-pick-drafts/submit',
      expect.objectContaining({ draftId: 'draft-001' }),
    );
  });
});

describe('台账口径', () => {
  it('现有出库单是既成事实，一律已出库；不看 status 字段', () => {
    expect(ledgerStatusLabel('legacy', 'closed')).toBe('已出库');
    expect(ledgerStatusLabel('legacy', '')).toBe('已出库');
  });

  it('本系统草稿按自身状态翻译，未知状态原样返回', () => {
    expect(ledgerStatusLabel('ours', 'submitted')).toBe('已提交');
    expect(ledgerStatusLabel('ours', 'draft')).toBe('草稿');
    expect(ledgerStatusLabel('ours', '')).toBe('—');
    expect(ledgerStatusLabel('ours', 'weird')).toBe('weird');
  });

  it('来源标签区分两段', () => {
    expect(ledgerSourceLabel('legacy')).toBe('现有出库单');
    expect(ledgerSourceLabel('ours')).toBe('本系统草稿');
  });

  it('listDrafts 带真分页参数', async () => {
    const client: HttpClient = {
      get: vi.fn(async () => ({ items: [], total: 0, page: 2, pageSize: 20 })),
      post: vi.fn(),
    } as unknown as HttpClient;
    const repo = createDraftRepo(client);
    await repo.listDrafts(2, 20);
    expect(client.get).toHaveBeenCalledWith(
      '/api/tnet/shop-material-pick-drafts?page=2&pageSize=20',
    );
  });
});
