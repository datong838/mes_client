import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-sharedDraftHandoff
 * 页面：换人前核对草稿（Shared Draft Handoff）
 * 域：page / 模块：TNET
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateHandoffInput / loadHandoff / submitHandoff）
 *  - service: 业务规则（草稿核对、幂等键生成、状态流转）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type HandoffStatus = 'pending' | 'confirmed' | 'rejected';

export interface DraftSummary {
  draftId: string;
  title: string;
  ownerId: string;
  ownerName: string;
  updatedAt: string;
  revision: number;
  checklist: DraftChecklistItem[];
}

export interface DraftChecklistItem {
  key: string;
  label: string;
  checked: boolean;
}

export interface HandoffRecord {
  handoffId: string;
  draftId: string;
  fromUserId: string;
  toUserId: string;
  status: HandoffStatus;
  idempotencyKey: string;
  createdAt: string;
}

export interface HandoffInput {
  draftId: string;
  toUserId: string;
  checklist: DraftChecklistItem[];
  idempotencyKey: string;
}

export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'DRAFT_NOT_FOUND'
  | 'CHECKLIST_INCOMPLETE'
  | 'CONFLICT'
  | 'NETWORK_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ApiError };

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（上游 T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 默认客户端：基于 fetch，接真 API（不 mock）。 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const join = (path: string): string =>
    baseUrl.endsWith('/') ? baseUrl.slice(0, -1) + path : baseUrl + path;

  return {
    async get<T>(path: string): Promise<T> {
      const res = await fetch(join(path), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} on GET ${path}`);
      }
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} on POST ${path}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export function validateHandoffInput(input: Partial<HandoffInput>): Result<HandoffInput> {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: { code: 'INVALID_INPUT', message: '入参必须为对象' } };
  }
  const draftId = typeof input.draftId === 'string' ? input.draftId.trim() : '';
  if (draftId.length === 0) {
    return { ok: false, error: { code: 'INVALID_INPUT', message: 'draftId 不能为空' } };
  }
  const toUserId = typeof input.toUserId === 'string' ? input.toUserId.trim() : '';
  if (toUserId.length === 0) {
    return { ok: false, error: { code: 'INVALID_INPUT', message: 'toUserId 不能为空' } };
  }
  const idempotencyKey =
    typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim() : '';
  if (idempotencyKey.length === 0) {
    return { ok: false, error: { code: 'INVALID_INPUT', message: 'idempotencyKey 不能为空' } };
  }
  if (!Array.isArray(input.checklist) || input.checklist.length === 0) {
    return { ok: false, error: { code: 'INVALID_INPUT', message: 'checklist 不能为空' } };
  }
  const checklist: DraftChecklistItem[] = [];
  for (const raw of input.checklist) {
    if (
      !raw ||
      typeof raw.key !== 'string' ||
      raw.key.trim().length === 0 ||
      typeof raw.label !== 'string' ||
      typeof raw.checked !== 'boolean'
    ) {
      return { ok: false, error: { code: 'INVALID_INPUT', message: 'checklist 项格式非法' } };
    }
    checklist.push({ key: raw.key.trim(), label: raw.label, checked: raw.checked });
  }
  return { ok: true, value: { draftId, toUserId, checklist, idempotencyKey } };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function isChecklistComplete(checklist: DraftChecklistItem[]): boolean {
  return checklist.length > 0 && checklist.every((item) => item.checked);
}

/** 生成幂等键：同一草稿 + 同一接收人 + 同一修订号 => 同一键。 */
export function buildIdempotencyKey(draftId: string, toUserId: string, revision: number): string {
  return `handoff:${draftId}:${toUserId}:${revision}`;
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export interface HandoffRepo {
  fetchDraft(draftId: string): Promise<DraftSummary>;
  submitHandoff(input: HandoffInput): Promise<HandoffRecord>;
}

export function createHandoffRepo(client: HttpClient): HandoffRepo {
  return {
    async fetchDraft(draftId: string): Promise<DraftSummary> {
      return client.get<DraftSummary>(`/api/tnet/drafts/${encodeURIComponent(draftId)}`);
    },
    async submitHandoff(input: HandoffInput): Promise<HandoffRecord> {
      return client.post<HandoffRecord>('/api/tnet/drafts/handoff', input);
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export async function loadHandoffDraft(
  repo: HandoffRepo,
  draftId: string,
): Promise<Result<DraftSummary>> {
  if (typeof draftId !== 'string' || draftId.trim().length === 0) {
    return { ok: false, error: { code: 'INVALID_INPUT', message: 'draftId 不能为空' } };
  }
  try {
    const draft = await repo.fetchDraft(draftId.trim());
    if (!draft || typeof draft.draftId !== 'string') {
      return { ok: false, error: { code: 'DRAFT_NOT_FOUND', message: '草稿不存在' } };
    }
    return { ok: true, value: draft };
  } catch (err) {
    return { ok: false, error: { code: 'NETWORK_ERROR', message: toMessage(err) } };
  }
}

export async function submitHandoff(
  repo: HandoffRepo,
  rawInput: Partial<HandoffInput>,
): Promise<Result<HandoffRecord>> {
  const validated = validateHandoffInput(rawInput);
  if (!validated.ok) {
    return validated;
  }
  const input = validated.value;
  if (!isChecklistComplete(input.checklist)) {
    return { ok: false, error: { code: 'CHECKLIST_INCOMPLETE', message: '草稿核对项未全部完成' } };
  }
  try {
    const record = await repo.submitHandoff(input);
    if (!record || typeof record.handoffId !== 'string') {
      return { ok: false, error: { code: 'CONFLICT', message: '交接记录返回异常' } };
    }
    return { ok: true, value: record };
  } catch (err) {
    return { ok: false, error: { code: 'NETWORK_ERROR', message: toMessage(err) } };
  }
}

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface SharedDraftHandoffProps {
  draftId: string;
  toUserId: string;
  client?: HttpClient;
}

export function SharedDraftHandoff(props: SharedDraftHandoffProps): JSX.Element {
  const { draftId, toUserId } = props;
  const client = useMemo<HttpClient>(() => props.client ?? createFetchHttpClient(), [props.client]);
  const repo = useMemo<HandoffRepo>(() => createHandoffRepo(client), [client]);

  const [draft, setDraft] = useState<DraftSummary | null>(null);
  const [checklist, setChecklist] = useState<DraftChecklistItem[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [record, setRecord] = useState<HandoffRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void loadHandoffDraft(repo, draftId).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (res.ok) {
        setDraft(res.value);
        setChecklist(res.value.checklist.map((item) => ({ ...item })));
        setError(null);
      } else {
        setError(res.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [repo, draftId]);

  const toggleItem = useCallback((key: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.key === key ? { ...item, checked: !item.checked } : item)),
    );
  }, []);

  const onConfirm = useCallback(async () => {
    if (!draft) return;
    setLoading(true);
    const idempotencyKey = buildIdempotencyKey(draft.draftId, toUserId, draft.revision);
    const res = await submitHandoff(repo, {
      draftId: draft.draftId,
      toUserId,
      checklist,
      idempotencyKey,
    });
    setLoading(false);
    if (res.ok) {
      setRecord(res.value);
      setError(null);
    } else {
      setError(res.error);
    }
  }, [draft, toUserId, checklist, repo]);

  const complete = isChecklistComplete(checklist);

  return (
    <section className="page-shared-draft-handoff" data-testid="shared-draft-handoff">
      <header className="page-header">
        <h1>换人前核对草稿</h1>
        <p className="subtitle">交接给：{toUserId}</p>
      </header>

      {loading && <div data-testid="loading">加载中…</div>}

      {error && (
        <div className="error" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      )}

      {draft && (
        <article className="draft-summary" data-testid="draft-summary">
          <h2>{draft.title}</h2>
          <dl>
            <dt>草稿编号</dt>
            <dd>{draft.draftId}</dd>
            <dt>当前负责人</dt>
            <dd>{draft.ownerName}</dd>
            <dt>修订号</dt>
            <dd>{draft.revision}</dd>
            <dt>更新时间</dt>
            <dd>{draft.updatedAt}</dd>
          </dl>
        </article>
      )}

      {checklist.length > 0 && (
        <ul className="checklist" data-testid="checklist">
          {checklist.map((item) => (
            <li key={item.key}>
              <label>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleItem(item.key)}
                  data-testid={`check-${item.key}`}
                />
                {item.label}
              </label>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        disabled={!draft || !complete || loading}
        onClick={() => void onConfirm()}
        data-testid="confirm-handoff"
      >
        确认交接
      </button>

      {record && (
        <div className="handoff-record" data-testid="handoff-record">
          交接已提交：{record.handoffId}（{record.status}）
        </div>
      )}
    </section>
  );
}

export default SharedDraftHandoff;
