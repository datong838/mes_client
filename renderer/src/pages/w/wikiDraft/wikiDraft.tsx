import * as React from 'react';

/**
 * T-W-wikiDraft — 编辑车间知识草稿 页面
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（本页通过注入的 apiClient 调用，不 mock）
 *  - T-W1-shell: client/renderer/src/shell/w/shell.tsx
 *  - T-F1-workbench-home: client/renderer/src/framework/workbench-home/index.ts
 *
 * 说明：为避免在编译期强耦合尚未稳定的上游模块，这里以结构化类型（duck typing）
 * 声明所需的最小接口，运行时由 shell / workbench-home 注入真实实现。
 */

/** 类型化 HTTP 客户端的最小接口（来自 T-D2-api-client） */
export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
}

/** 草稿实体 */
export interface WikiDraft {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
  version: number;
}

/** 保存请求体 */
export interface SaveWikiDraftInput {
  id: string;
  title: string;
  content: string;
  version: number;
}

/** 保存结果 */
export interface SaveWikiDraftResult {
  draft: WikiDraft;
  /** 幂等键回显，便于前端去重 */
  idempotencyKey: string;
}

/** 页面 props */
export interface WikiDraftPageProps {
  apiClient: ApiClient;
  /** 草稿 id，缺省时由页面自行创建新草稿 */
  draftId?: string;
  /** 幂等键生成器，默认使用内置实现 */
  makeIdempotencyKey?: () => string;
}

/** 错误码 */
export const WikiDraftErrorCode = {
  INVALID_TITLE: 'WIKI_DRAFT_INVALID_TITLE',
  INVALID_CONTENT: 'WIKI_DRAFT_INVALID_CONTENT',
  INVALID_ID: 'WIKI_DRAFT_INVALID_ID',
  INVALID_VERSION: 'WIKI_DRAFT_INVALID_VERSION',
  DUPLICATE_SUBMIT: 'WIKI_DRAFT_DUPLICATE_SUBMIT',
  LOAD_FAILED: 'WIKI_DRAFT_LOAD_FAILED',
  SAVE_FAILED: 'WIKI_DRAFT_SAVE_FAILED',
} as const;

export type WikiDraftErrorCodeValue =
  (typeof WikiDraftErrorCode)[keyof typeof WikiDraftErrorCode];

/** 业务错误 */
export class WikiDraftError extends Error {
  public readonly code: WikiDraftErrorCodeValue;
  constructor(code: WikiDraftErrorCodeValue, message: string) {
    super(message);
    this.name = 'WikiDraftError';
    this.code = code;
  }
}

/** 默认幂等键生成器 */
export function defaultMakeIdempotencyKey(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `wiki-draft-${Date.now().toString(36)}-${rand}`;
}

/** 输入校验：标题 */
export function validateTitle(title: unknown): string {
  if (typeof title !== 'string') {
    throw new WikiDraftError(WikiDraftErrorCode.INVALID_TITLE, '标题必须是字符串');
  }
  const trimmed = title.trim();
  if (trimmed.length === 0) {
    throw new WikiDraftError(WikiDraftErrorCode.INVALID_TITLE, '标题不能为空');
  }
  if (trimmed.length > 120) {
    throw new WikiDraftError(WikiDraftErrorCode.INVALID_TITLE, '标题长度不能超过 120');
  }
  return trimmed;
}

/** 输入校验：正文 */
export function validateContent(content: unknown): string {
  if (typeof content !== 'string') {
    throw new WikiDraftError(WikiDraftErrorCode.INVALID_CONTENT, '正文必须是字符串');
  }
  if (content.length > 20000) {
    throw new WikiDraftError(WikiDraftErrorCode.INVALID_CONTENT, '正文长度不能超过 20000');
  }
  return content;
}

/** 输入校验：id */
export function validateId(id: unknown): string {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new WikiDraftError(WikiDraftErrorCode.INVALID_ID, '草稿 id 非法');
  }
  return id.trim();
}

/** 输入校验：版本号 */
export function validateVersion(version: unknown): number {
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
    throw new WikiDraftError(WikiDraftErrorCode.INVALID_VERSION, '版本号非法');
  }
  return version;
}

/** 组装并校验保存入参 */
export function buildSaveInput(
  draftId: string,
  title: string,
  content: string,
  version: number,
): SaveWikiDraftInput {
  return {
    id: validateId(draftId),
    title: validateTitle(title),
    content: validateContent(content),
    version: validateVersion(version),
  };
}

/** 幂等提交器：同一幂等键只允许提交一次 */
export class IdempotentSubmitter {
  private readonly seen = new Set<string>();

  public has(key: string): boolean {
    return this.seen.has(key);
  }

  public mark(key: string): void {
    this.seen.add(key);
  }

  public reset(): void {
    this.seen.clear();
  }
}

/** 加载草稿（service 层，接真 API） */
export async function loadWikiDraft(
  apiClient: ApiClient,
  draftId: string,
): Promise<WikiDraft> {
  const id = validateId(draftId);
  try {
    const draft = await apiClient.get<WikiDraft>(`/api/tnet/page/wiki-drafts/${encodeURIComponent(id)}`);
    if (!draft || typeof draft.id !== 'string') {
      throw new WikiDraftError(WikiDraftErrorCode.LOAD_FAILED, '草稿数据格式非法');
    }
    return draft;
  } catch (err) {
    if (err instanceof WikiDraftError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new WikiDraftError(WikiDraftErrorCode.LOAD_FAILED, `加载草稿失败: ${msg}`);
  }
}

/** 保存草稿（service 层，接真 API，带幂等） */
export async function saveWikiDraft(
  apiClient: ApiClient,
  input: SaveWikiDraftInput,
  idempotencyKey: string,
  submitter: IdempotentSubmitter,
): Promise<SaveWikiDraftResult> {
  const validated = buildSaveInput(input.id, input.title, input.content, input.version);
  if (typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
    throw new WikiDraftError(WikiDraftErrorCode.DUPLICATE_SUBMIT, '幂等键非法');
  }
  if (submitter.has(idempotencyKey)) {
    throw new WikiDraftError(WikiDraftErrorCode.DUPLICATE_SUBMIT, '重复提交，已忽略');
  }
  submitter.mark(idempotencyKey);
  try {
    const result = await apiClient.put<SaveWikiDraftResult>(
      `/api/tnet/page/wiki-drafts/${encodeURIComponent(validated.id)}`,
      { ...validated, idempotencyKey },
    );
    if (!result || !result.draft) {
      throw new WikiDraftError(WikiDraftErrorCode.SAVE_FAILED, '保存返回格式非法');
    }
    return result;
  } catch (err) {
    if (err instanceof WikiDraftError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new WikiDraftError(WikiDraftErrorCode.SAVE_FAILED, `保存草稿失败: ${msg}`);
  }
}

/** 页面组件：编辑车间知识草稿 */
export function WikiDraftPage(props: WikiDraftPageProps): React.ReactElement {
  const { apiClient, draftId, makeIdempotencyKey } = props;
  const [title, setTitle] = React.useState<string>('');
  const [content, setContent] = React.useState<string>('');
  const [version, setVersion] = React.useState<number>(0);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [saving, setSaving] = React.useState<boolean>(false);
  const [message, setMessage] = React.useState<string>('');
  const [error, setError] = React.useState<string>('');
  const submitterRef = React.useRef<IdempotentSubmitter>(new IdempotentSubmitter());
  const keyFactory = makeIdempotencyKey ?? defaultMakeIdempotencyKey;

  React.useEffect(() => {
    if (!draftId) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    loadWikiDraft(apiClient, draftId)
      .then((draft) => {
        if (cancelled) {
          return;
        }
        setTitle(draft.title);
        setContent(draft.content);
        setVersion(draft.version);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [apiClient, draftId]);

  const handleSave = React.useCallback(async (): Promise<void> => {
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const id = draftId ?? `draft-${Date.now().toString(36)}`;
      const input = buildSaveInput(id, title, content, version);
      const key = keyFactory();
      const result = await saveWikiDraft(apiClient, input, key, submitterRef.current);
      setVersion(result.draft.version);
      setMessage(`已保存（版本 ${result.draft.version}）`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }, [apiClient, content, draftId, keyFactory, title, version]);

  return (
    <section className="wiki-draft-page" data-testid="wiki-draft-page">
      <header className="wiki-draft-page__header">
        <h1>编辑车间知识草稿</h1>
        <span className="wiki-draft-page__version" data-testid="wiki-draft-version">
          v{version}
        </span>
      </header>
      {loading ? <p data-testid="wiki-draft-loading">加载中…</p> : null}
      <label className="wiki-draft-page__field">
        <span>标题</span>
        <input
          type="text"
          data-testid="wiki-draft-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="请输入草稿标题"
        />
      </label>
      <label className="wiki-draft-page__field">
        <span>正文</span>
        <textarea
          data-testid="wiki-draft-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={12}
          placeholder="请输入车间知识内容"
        />
      </label>
      <div className="wiki-draft-page__actions">
        <button
          type="button"
          data-testid="wiki-draft-save"
          disabled={saving}
          onClick={() => {
            void handleSave();
          }}
        >
          {saving ? '保存中…' : '保存草稿'}
        </button>
      </div>
      {message ? (
        <p className="wiki-draft-page__message" data-testid="wiki-draft-message">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="wiki-draft-page__error" data-testid="wiki-draft-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

export default WikiDraftPage;
