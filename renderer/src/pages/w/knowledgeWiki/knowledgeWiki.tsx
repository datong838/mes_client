import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.knowledgeWiki —— 岗位知识库页面
 *
 * 依赖：
 *  - T-D2-api-client：类型化 HTTP 客户端（通过注入的 apiClient 使用，接真 API，不 mock）
 *  - T-W1-shell：页面挂载在 shell 内
 *  - T-F1-workbench-home：工作台首页入口
 *  - T-wiki.acceptExtractedDraft：草稿采纳接口（服务端）
 */

export interface WikiDraft {
  id: string;
  title: string;
  summary: string;
  content: string;
  status: 'pending' | 'accepted' | 'rejected';
  updatedAt: string;
}

export interface WikiArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  tags: string[];
  updatedAt: string;
}

export interface AcceptExtractedDraftRequest {
  draftId: string;
  title: string;
  content: string;
}

export interface AcceptExtractedDraftResponse {
  articleId: string;
  acceptedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface KnowledgeWikiPageProps {
  apiClient: ApiClient;
  /** 岗位标识，用于按岗位过滤知识库 */
  positionId: string;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; articles: WikiArticle[]; drafts: WikiDraft[] };

export const KNOWLEDGE_WIKI_ENDPOINTS = {
  articles: (positionId: string) => `/api/wiki/articles?positionId=${encodeURIComponent(positionId)}`,
  drafts: (positionId: string) => `/api/wiki/drafts?positionId=${encodeURIComponent(positionId)}`,
  acceptDraft: '/api/wiki/acceptExtractedDraft',
} as const;

export function validatePositionId(positionId: string): string | null {
  if (typeof positionId !== 'string' || positionId.trim().length === 0) {
    return 'E_POSITION_ID_REQUIRED: 岗位标识不能为空';
  }
  if (positionId.length > 128) {
    return 'E_POSITION_ID_TOO_LONG: 岗位标识过长';
  }
  return null;
}

export function validateAcceptDraftRequest(req: AcceptExtractedDraftRequest): string | null {
  if (!req || typeof req !== 'object') {
    return 'E_REQUEST_INVALID: 请求体非法';
  }
  if (typeof req.draftId !== 'string' || req.draftId.trim().length === 0) {
    return 'E_DRAFT_ID_REQUIRED: 草稿标识不能为空';
  }
  if (typeof req.title !== 'string' || req.title.trim().length === 0) {
    return 'E_TITLE_REQUIRED: 标题不能为空';
  }
  if (typeof req.content !== 'string' || req.content.trim().length === 0) {
    return 'E_CONTENT_REQUIRED: 内容不能为空';
  }
  return null;
}

/** 幂等键：同一草稿重复采纳只提交一次 */
export function buildAcceptIdempotencyKey(draftId: string): string {
  return `wiki.acceptExtractedDraft:${draftId}`;
}

export function KnowledgeWikiPage(props: KnowledgeWikiPageProps): React.ReactElement {
  const { apiClient, positionId } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [submittingDraftId, setSubmittingDraftId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const positionError = useMemo(() => validatePositionId(positionId), [positionId]);

  const load = useCallback(async (): Promise<void> => {
    const invalid = validatePositionId(positionId);
    if (invalid) {
      setState({ kind: 'error', message: invalid });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const [articles, drafts] = await Promise.all([
        apiClient.get<WikiArticle[]>(KNOWLEDGE_WIKI_ENDPOINTS.articles(positionId)),
        apiClient.get<WikiDraft[]>(KNOWLEDGE_WIKI_ENDPOINTS.drafts(positionId)),
      ]);
      setState({ kind: 'ready', articles, drafts });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setState({ kind: 'error', message: `E_LOAD_FAILED: ${message}` });
    }
  }, [apiClient, positionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAccept = useCallback(
    async (draft: WikiDraft): Promise<void> => {
      setError(null);
      setNotice(null);
      const req: AcceptExtractedDraftRequest = {
        draftId: draft.id,
        title: draft.title,
        content: draft.content,
      };
      const invalid = validateAcceptDraftRequest(req);
      if (invalid) {
        setError(invalid);
        return;
      }
      if (submittingDraftId === draft.id) {
        return;
      }
      setSubmittingDraftId(draft.id);
      try {
        const res = await apiClient.post<AcceptExtractedDraftResponse>(
          KNOWLEDGE_WIKI_ENDPOINTS.acceptDraft,
          { ...req, idempotencyKey: buildAcceptIdempotencyKey(draft.id) },
        );
        setNotice(`已采纳草稿 ${draft.id}，生成文章 ${res.articleId}`);
        await load();
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        setError(`E_ACCEPT_FAILED: ${message}`);
      } finally {
        setSubmittingDraftId(null);
      }
    },
    [apiClient, load, submittingDraftId],
  );

  if (positionError) {
    return (
      <section data-testid="knowledge-wiki-page" data-state="invalid">
        <h1>岗位知识库</h1>
        <p role="alert">{positionError}</p>
      </section>
    );
  }

  return (
    <section data-testid="knowledge-wiki-page" data-state={state.kind}>
      <header>
        <h1>岗位知识库</h1>
        <p>岗位：{positionId}</p>
        <button type="button" onClick={() => void load()} disabled={state.kind === 'loading'}>
          刷新
        </button>
      </header>

      {notice ? <p role="status">{notice}</p> : null}
      {error ? <p role="alert">{error}</p> : null}

      {state.kind === 'loading' ? <p>加载中…</p> : null}
      {state.kind === 'error' ? <p role="alert">{state.message}</p> : null}

      {state.kind === 'ready' ? (
        <div>
          <section aria-label="待采纳草稿">
            <h2>待采纳草稿</h2>
            {state.drafts.length === 0 ? (
              <p>暂无草稿</p>
            ) : (
              <ul>
                {state.drafts.map((draft) => (
                  <li key={draft.id} data-testid={`draft-${draft.id}`}>
                    <strong>{draft.title}</strong>
                    <p>{draft.summary}</p>
                    <button
                      type="button"
                      onClick={() => void handleAccept(draft)}
                      disabled={submittingDraftId === draft.id || draft.status !== 'pending'}
                    >
                      {submittingDraftId === draft.id ? '采纳中…' : '采纳'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="知识库文章">
            <h2>知识库文章</h2>
            {state.articles.length === 0 ? (
              <p>暂无文章</p>
            ) : (
              <ul>
                {state.articles.map((article) => (
                  <li key={article.id} data-testid={`article-${article.id}`}>
                    <strong>{article.title}</strong>
                    <p>{article.summary}</p>
                    <small>{article.tags.join(' / ')}</small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </section>
  );
}

export default KnowledgeWikiPage;
