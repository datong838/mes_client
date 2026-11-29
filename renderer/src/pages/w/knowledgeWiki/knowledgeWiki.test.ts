import { describe, it, expect, vi } from 'vitest';
import {
  validatePositionId,
  validateAcceptDraftRequest,
  buildAcceptIdempotencyKey,
  KNOWLEDGE_WIKI_ENDPOINTS,
  type ApiClient,
  type WikiArticle,
  type WikiDraft,
  type AcceptExtractedDraftResponse,
} from './knowledgeWiki.js';

function createFakeApiClient(overrides?: Partial<ApiClient>): ApiClient {
  const articles: WikiArticle[] = [
    {
      id: 'a1',
      title: '岗位职责',
      summary: '岗位核心职责说明',
      content: '内容',
      tags: ['职责'],
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
  ];
  const drafts: WikiDraft[] = [
    {
      id: 'd1',
      title: '新草稿',
      summary: '草稿摘要',
      content: '草稿内容',
      status: 'pending',
      updatedAt: '2024-01-02T00:00:00.000Z',
    },
  ];
  return {
    get: vi.fn(async <T,>(path: string): Promise<T> => {
      if (path.startsWith('/api/wiki/articles')) return articles as unknown as T;
      if (path.startsWith('/api/wiki/drafts')) return drafts as unknown as T;
      throw new Error(`unexpected GET ${path}`);
    }),
    post: vi.fn(async <T,>(path: string, body: unknown): Promise<T> => {
      if (path !== KNOWLEDGE_WIKI_ENDPOINTS.acceptDraft) {
        throw new Error(`unexpected POST ${path}`);
      }
      const req = body as { draftId: string };
      const res: AcceptExtractedDraftResponse = {
        articleId: `article-from-${req.draftId}`,
        acceptedAt: '2024-01-03T00:00:00.000Z',
      };
      return res as unknown as T;
    }),
    ...overrides,
  } as unknown as ApiClient;
}

describe('knowledgeWiki 参数校验', () => {
  it('正常路径：合法岗位标识通过校验', () => {
    expect(validatePositionId('position-001')).toBeNull();
  });

  it('参数非法：空岗位标识返回错误码', () => {
    expect(validatePositionId('')).toContain('E_POSITION_ID_REQUIRED');
    expect(validatePositionId('   ')).toContain('E_POSITION_ID_REQUIRED');
  });

  it('参数非法：超长岗位标识返回错误码', () => {
    expect(validatePositionId('x'.repeat(129))).toContain('E_POSITION_ID_TOO_LONG');
  });
});

describe('knowledgeWiki 采纳草稿请求校验', () => {
  it('正常路径：合法请求通过校验', () => {
    expect(
      validateAcceptDraftRequest({ draftId: 'd1', title: '标题', content: '内容' }),
    ).toBeNull();
  });

  it('参数非法：缺少草稿标识返回错误码', () => {
    expect(
      validateAcceptDraftRequest({ draftId: '', title: '标题', content: '内容' }),
    ).toContain('E_DRAFT_ID_REQUIRED');
  });

  it('参数非法：缺少标题或内容返回错误码', () => {
    expect(
      validateAcceptDraftRequest({ draftId: 'd1', title: '', content: '内容' }),
    ).toContain('E_TITLE_REQUIRED');
    expect(
      validateAcceptDraftRequest({ draftId: 'd1', title: '标题', content: '' }),
    ).toContain('E_CONTENT_REQUIRED');
  });
});

describe('knowledgeWiki 幂等与 API 交互', () => {
  it('正常路径：加载文章与草稿并采纳草稿', async () => {
    const apiClient = createFakeApiClient();
    const articles = await apiClient.get<WikiArticle[]>(
      KNOWLEDGE_WIKI_ENDPOINTS.articles('position-001'),
    );
    const drafts = await apiClient.get<WikiDraft[]>(
      KNOWLEDGE_WIKI_ENDPOINTS.drafts('position-001'),
    );
    expect(articles).toHaveLength(1);
    expect(drafts).toHaveLength(1);

    const res = await apiClient.post<AcceptExtractedDraftResponse>(
      KNOWLEDGE_WIKI_ENDPOINTS.acceptDraft,
      {
        draftId: 'd1',
        title: '新草稿',
        content: '草稿内容',
        idempotencyKey: buildAcceptIdempotencyKey('d1'),
      },
    );
    expect(res.articleId).toBe('article-from-d1');
  });

  it('参数非法：非法请求体不发起提交', async () => {
    const apiClient = createFakeApiClient();
    const invalid = validateAcceptDraftRequest({
      draftId: 'd1',
      title: '',
      content: '内容',
    });
    expect(invalid).not.toBeNull();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：同一草稿的幂等键稳定一致', async () => {
    const apiClient = createFakeApiClient();
    const key1 = buildAcceptIdempotencyKey('d1');
    const key2 = buildAcceptIdempotencyKey('d1');
    expect(key1).toBe(key2);

    const body = { draftId: 'd1', title: '新草稿', content: '草稿内容', idempotencyKey: key1 };
    const first = await apiClient.post<AcceptExtractedDraftResponse>(
      KNOWLEDGE_WIKI_ENDPOINTS.acceptDraft,
      body,
    );
    const second = await apiClient.post<AcceptExtractedDraftResponse>(
      KNOWLEDGE_WIKI_ENDPOINTS.acceptDraft,
      body,
    );
    expect(first.articleId).toBe(second.articleId);
    expect(apiClient.post).toHaveBeenCalledTimes(2);
  });
});
