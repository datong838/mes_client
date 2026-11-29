import { describe, expect, it, vi } from 'vitest';
import {
  IdempotentSubmitter,
  WikiDraftError,
  WikiDraftErrorCode,
  buildSaveInput,
  defaultMakeIdempotencyKey,
  loadWikiDraft,
  saveWikiDraft,
  validateContent,
  validateId,
  validateTitle,
  validateVersion,
  type ApiClient,
  type SaveWikiDraftResult,
  type WikiDraft,
} from './wikiDraft.js';

function makeDraft(overrides: Partial<WikiDraft> = {}): WikiDraft {
  return {
    id: 'draft-1',
    title: '车间知识',
    content: '内容',
    updatedAt: '2024-01-01T00:00:00.000Z',
    version: 1,
    ...overrides,
  };
}

function makeApiClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => makeDraft()),
    post: vi.fn(async () => ({})),
    put: vi.fn(async () => ({ draft: makeDraft({ version: 2 }), idempotencyKey: 'k' })),
    ...overrides,
  } as unknown as ApiClient;
}

describe('wikiDraft 输入校验', () => {
  it('正常路径：合法输入通过校验', () => {
    expect(validateTitle('  车间知识  ')).toBe('车间知识');
    expect(validateContent('正文')).toBe('正文');
    expect(validateId(' draft-1 ')).toBe('draft-1');
    expect(validateVersion(3)).toBe(3);
    expect(buildSaveInput('draft-1', '标题', '正文', 0)).toEqual({
      id: 'draft-1',
      title: '标题',
      content: '正文',
      version: 0,
    });
  });

  it('参数非法：空标题/超长标题/非法版本抛出对应错误码', () => {
    expect(() => validateTitle('   ')).toThrowError(WikiDraftError);
    try {
      validateTitle('');
    } catch (err) {
      expect((err as WikiDraftError).code).toBe(WikiDraftErrorCode.INVALID_TITLE);
    }
    expect(() => validateTitle('x'.repeat(121))).toThrowError(WikiDraftError);
    expect(() => validateVersion(-1)).toThrowError(WikiDraftError);
    expect(() => validateVersion(1.5)).toThrowError(WikiDraftError);
    expect(() => validateId('')).toThrowError(WikiDraftError);
    expect(() => validateContent(123 as unknown)).toThrowError(WikiDraftError);
  });

  it('重复提交：同一幂等键第二次提交被拒绝', async () => {
    const apiClient = makeApiClient();
    const submitter = new IdempotentSubmitter();
    const input = buildSaveInput('draft-1', '标题', '正文', 1);
    const first = await saveWikiDraft(apiClient, input, 'key-1', submitter);
    expect(first.draft.version).toBe(2);
    await expect(saveWikiDraft(apiClient, input, 'key-1', submitter)).rejects.toMatchObject({
      code: WikiDraftErrorCode.DUPLICATE_SUBMIT,
    });
    expect(apiClient.put).toHaveBeenCalledTimes(1);
  });
});

describe('wikiDraft 服务层', () => {
  it('正常路径：加载与保存走真 API 客户端', async () => {
    const apiClient = makeApiClient();
    const draft = await loadWikiDraft(apiClient, 'draft-1');
    expect(draft.id).toBe('draft-1');
    expect(apiClient.get).toHaveBeenCalledWith('/api/tnet/page/wiki-drafts/draft-1');

    const submitter = new IdempotentSubmitter();
    const result: SaveWikiDraftResult = await saveWikiDraft(
      apiClient,
      buildSaveInput('draft-1', '标题', '正文', 1),
      'key-2',
      submitter,
    );
    expect(result.draft.version).toBe(2);
    expect(apiClient.put).toHaveBeenCalledWith(
      '/api/tnet/page/wiki-drafts/draft-1',
      expect.objectContaining({ idempotencyKey: 'key-2' }),
    );
  });

  it('参数非法：加载非法 id 与保存非法入参抛出错误码', async () => {
    const apiClient = makeApiClient();
    await expect(loadWikiDraft(apiClient, '')).rejects.toMatchObject({
      code: WikiDraftErrorCode.INVALID_ID,
    });
    const submitter = new IdempotentSubmitter();
    await expect(
      saveWikiDraft(
        apiClient,
        { id: 'draft-1', title: '', content: '正文', version: 1 },
        'key-3',
        submitter,
      ),
    ).rejects.toMatchObject({ code: WikiDraftErrorCode.INVALID_TITLE });
    await expect(
      saveWikiDraft(
        apiClient,
        buildSaveInput('draft-1', '标题', '正文', 1),
        '',
        submitter,
      ),
    ).rejects.toMatchObject({ code: WikiDraftErrorCode.DUPLICATE_SUBMIT });
  });

  it('重复提交：不同幂等键可再次提交，且默认幂等键唯一', async () => {
    const apiClient = makeApiClient();
    const submitter = new IdempotentSubmitter();
    const input = buildSaveInput('draft-1', '标题', '正文', 1);
    await saveWikiDraft(apiClient, input, 'key-a', submitter);
    await saveWikiDraft(apiClient, input, 'key-b', submitter);
    expect(apiClient.put).toHaveBeenCalledTimes(2);
    const k1 = defaultMakeIdempotencyKey();
    const k2 = defaultMakeIdempotencyKey();
    expect(k1).not.toBe(k2);
    expect(k1.startsWith('wiki-draft-')).toBe(true);
  });
});
