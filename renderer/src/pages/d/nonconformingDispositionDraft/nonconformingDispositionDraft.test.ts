import { describe, expect, it, vi } from 'vitest';
import {
  API_BASE,
  DraftDuplicateError,
  DraftValidationError,
  buildIdempotencyKey,
  createDraftService,
  validateDraftForm,
  type DraftFormValues,
  type HttpClient,
  type NonconformingDispositionDraft,
} from './nonconformingDispositionDraft.js';

function makeForm(overrides: Partial<DraftFormValues> = {}): DraftFormValues {
  return {
    nonconformingId: 'NC-20240001',
    dispositionType: 'rework',
    quantity: '12.5',
    unit: 'PCS',
    reason: '尺寸超差需返工',
    ...overrides,
  };
}

function makeDraft(overrides: Partial<NonconformingDispositionDraft> = {}): NonconformingDispositionDraft {
  return {
    id: 'draft-1',
    nonconformingId: 'NC-20240001',
    dispositionType: 'rework',
    quantity: 12.5,
    unit: 'PCS',
    reason: '尺寸超差需返工',
    status: 'draft',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeDraft()] })),
    post: vi.fn(async () => makeDraft()),
    put: vi.fn(async () => makeDraft()),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateDraftForm', () => {
  it('接受合法表单并归一化数值', () => {
    const result = validateDraftForm(makeForm());
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({
      nonconformingId: 'NC-20240001',
      dispositionType: 'rework',
      quantity: 12.5,
      unit: 'PCS',
      reason: '尺寸超差需返工',
    });
  });

  it('拒绝非法参数并返回字段错误', () => {
    const result = validateDraftForm(
      makeForm({ nonconformingId: '', quantity: '-3', unit: '', reason: '' }),
    );
    expect(result.ok).toBe(false);
    expect(result.errors.nonconformingId).toBeDefined();
    expect(result.errors.quantity).toBeDefined();
    expect(result.errors.unit).toBeDefined();
    expect(result.errors.reason).toBeDefined();
  });

  it('拒绝超过三位小数的数量', () => {
    const result = validateDraftForm(makeForm({ quantity: '1.2345' }));
    expect(result.ok).toBe(false);
    expect(result.errors.quantity).toContain('三位小数');
  });
});

describe('createDraftService', () => {
  it('正常路径：调用真 API 创建草稿并返回实体', async () => {
    const http = makeHttp();
    const service = createDraftService(http);
    const created = await service.create(makeForm());

    expect(created.id).toBe('draft-1');
    expect(http.post).toHaveBeenCalledTimes(1);
    const [path, body] = (http.post as ReturnType<typeof vi.fn>).mock.calls[0] as [string, unknown];
    expect(path).toBe(API_BASE);
    expect(body).toMatchObject({
      nonconformingId: 'NC-20240001',
      dispositionType: 'rework',
      quantity: 12.5,
      unit: 'PCS',
      reason: '尺寸超差需返工',
    });
  });

  it('参数非法：抛出 DraftValidationError 且不发起请求', async () => {
    const http = makeHttp();
    const service = createDraftService(http);

    await expect(service.create(makeForm({ quantity: '0' }))).rejects.toBeInstanceOf(
      DraftValidationError,
    );
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同内容第二次抛出 DraftDuplicateError', async () => {
    const http = makeHttp();
    const service = createDraftService(http);

    await service.create(makeForm());
    await expect(service.create(makeForm())).rejects.toBeInstanceOf(DraftDuplicateError);
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('列表接口返回真 API 数据', async () => {
    const http = makeHttp();
    const service = createDraftService(http);
    const items = await service.list();

    expect(items).toHaveLength(1);
    expect(http.get).toHaveBeenCalledWith(API_BASE);
  });
});

describe('buildIdempotencyKey', () => {
  it('相同内容生成相同幂等键', () => {
    expect(buildIdempotencyKey(makeForm())).toBe(buildIdempotencyKey(makeForm()));
  });

  it('不同内容生成不同幂等键', () => {
    expect(buildIdempotencyKey(makeForm())).not.toBe(
      buildIdempotencyKey(makeForm({ quantity: '99' })),
    );
  });
});
