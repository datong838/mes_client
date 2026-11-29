import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * M.page.mobileImprovementProgress
 * 移动端「填写措施进展草稿」页面。
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateDraft / submitDraft）
 *  - service: 业务规则（草稿合并、状态流转）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface ImprovementProgressDraft {
  /** 改进项 ID */
  improvementId: string;
  /** 措施进展描述 */
  progressText: string;
  /** 完成百分比 0-100 */
  progressPercent: number;
  /** 草稿版本号，用于乐观并发 */
  version: number;
}

export interface ImprovementProgressRecord extends ImprovementProgressDraft {
  id: string;
  updatedAt: string;
  status: 'draft' | 'submitted';
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NETWORK_ERROR'
  | 'CONFLICT'
  | 'NOT_FOUND'
  | 'UNKNOWN';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  put<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 校验（handler 层）
// ---------------------------------------------------------------------------

export const PROGRESS_TEXT_MAX = 500;

export function validateDraft(input: unknown): ApiResult<ImprovementProgressDraft> {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: '草稿必须为对象' } };
  }
  const raw = input as Record<string, unknown>;

  const improvementId = raw.improvementId;
  if (typeof improvementId !== 'string' || improvementId.trim().length === 0) {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: 'improvementId 不能为空' } };
  }

  const progressText = raw.progressText;
  if (typeof progressText !== 'string') {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: 'progressText 必须为字符串' } };
  }
  const trimmed = progressText.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: '措施进展不能为空' } };
  }
  if (trimmed.length > PROGRESS_TEXT_MAX) {
    return {
      ok: false,
      error: { code: 'INVALID_ARGUMENT', message: `措施进展不能超过 ${PROGRESS_TEXT_MAX} 字` },
    };
  }

  const progressPercent = raw.progressPercent;
  if (
    typeof progressPercent !== 'number' ||
    !Number.isFinite(progressPercent) ||
    progressPercent < 0 ||
    progressPercent > 100
  ) {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: '完成百分比需在 0-100 之间' } };
  }

  const version = raw.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: 'version 必须为非负整数' } };
  }

  return {
    ok: true,
    data: {
      improvementId: improvementId.trim(),
      progressText: trimmed,
      progressPercent: Math.round(progressPercent),
      version,
    },
  };
}

// ---------------------------------------------------------------------------
// repo 层：真 API 访问
// ---------------------------------------------------------------------------

export const API_BASE = '/api/tnet/improvement-progress';

export interface ProgressRepo {
  fetchDraft(improvementId: string): Promise<ImprovementProgressRecord>;
  saveDraft(draft: ImprovementProgressDraft): Promise<ImprovementProgressRecord>;
  submitDraft(draft: ImprovementProgressDraft): Promise<ImprovementProgressRecord>;
}

export function createProgressRepo(http: HttpClient): ProgressRepo {
  return {
    async fetchDraft(improvementId: string) {
      return http.get<ImprovementProgressRecord>(
        `${API_BASE}/${encodeURIComponent(improvementId)}`,
      );
    },
    async saveDraft(draft: ImprovementProgressDraft) {
      return http.put<ImprovementProgressRecord>(`${API_BASE}/${encodeURIComponent(draft.improvementId)}`, draft);
    },
    async submitDraft(draft: ImprovementProgressDraft) {
      return http.post<ImprovementProgressRecord>(
        `${API_BASE}/${encodeURIComponent(draft.improvementId)}/submit`,
        draft,
      );
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务编排
// ---------------------------------------------------------------------------

export interface ProgressService {
  load(improvementId: string): Promise<ApiResult<ImprovementProgressRecord>>;
  save(input: unknown): Promise<ApiResult<ImprovementProgressRecord>>;
  submit(input: unknown): Promise<ApiResult<ImprovementProgressRecord>>;
}

function toApiError(err: unknown): ApiError {
  if (typeof err === 'object' && err !== null) {
    const e = err as Record<string, unknown>;
    if (e.code === 'CONFLICT') {
      return { code: 'CONFLICT', message: '草稿已被他人修改，请刷新后重试' };
    }
    if (e.code === 'NOT_FOUND') {
      return { code: 'NOT_FOUND', message: '改进项不存在' };
    }
    if (typeof e.message === 'string') {
      return { code: 'NETWORK_ERROR', message: e.message };
    }
  }
  return { code: 'UNKNOWN', message: '请求失败，请稍后重试' };
}

export function createProgressService(repo: ProgressRepo): ProgressService {
  return {
    async load(improvementId: string) {
      if (typeof improvementId !== 'string' || improvementId.trim().length === 0) {
        return { ok: false, error: { code: 'INVALID_ARGUMENT', message: 'improvementId 不能为空' } };
      }
      try {
        const data = await repo.fetchDraft(improvementId.trim());
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
    async save(input: unknown) {
      const validated = validateDraft(input);
      if (!validated.ok) return validated;
      try {
        const data = await repo.saveDraft(validated.data);
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
    async submit(input: unknown) {
      const validated = validateDraft(input);
      if (!validated.ok) return validated;
      try {
        const data = await repo.submitDraft(validated.data);
        return { ok: true, data };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（基于 fetch，接真 API）
// ---------------------------------------------------------------------------

export function createFetchHttpClient(fetchImpl: typeof fetch): HttpClient {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      let payload: unknown = null;
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }
      const code =
        res.status === 409
          ? 'CONFLICT'
          : res.status === 404
            ? 'NOT_FOUND'
            : 'NETWORK_ERROR';
      const message =
        typeof payload === 'object' && payload !== null && typeof (payload as Record<string, unknown>).message === 'string'
          ? ((payload as Record<string, unknown>).message as string)
          : `HTTP ${res.status}`;
      throw { code, message };
    }
    return (await res.json()) as T;
  }

  return {
    get: <T,>(path: string) => request<T>('GET', path),
    post: <T,>(path: string, body: unknown) => request<T>('POST', path, body),
    put: <T,>(path: string, body: unknown) => request<T>('PUT', path, body),
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface MobileImprovementProgressProps {
  improvementId: string;
  /** 可注入的 HTTP 客户端；默认使用 fetch 接真 API */
  http?: HttpClient;
}

export function MobileImprovementProgress(props: MobileImprovementProgressProps): JSX.Element {
  const { improvementId } = props;
  const service = useMemo<ProgressService>(() => {
    const http = props.http ?? createFetchHttpClient(fetch);
    return createProgressService(createProgressRepo(http));
  }, [props.http]);

  const [progressText, setProgressText] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState<'draft' | 'submitted'>('draft');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    const result = await service.load(improvementId);
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setProgressText(result.data.progressText);
    setProgressPercent(result.data.progressPercent);
    setVersion(result.data.version);
    setStatus(result.data.status);
  }, [service, improvementId]);

  useEffect(() => {
    void load();
  }, [load]);

  const buildDraft = useCallback(
    () => ({ improvementId, progressText, progressPercent, version }),
    [improvementId, progressText, progressPercent, version],
  );

  const handleSave = useCallback(async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await service.save(buildDraft());
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setVersion(result.data.version);
    setStatus(result.data.status);
    setNotice('草稿已保存');
  }, [service, buildDraft]);

  const handleSubmit = useCallback(async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await service.submit(buildDraft());
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setVersion(result.data.version);
    setStatus(result.data.status);
    setNotice('措施进展已提交');
  }, [service, buildDraft]);

  return (
    <div className="m-page m-improvement-progress" data-testid="mobile-improvement-progress">
      <header className="m-page__header">
        <h1>填写措施进展</h1>
        <span className="m-page__status" data-testid="progress-status">
          {status === 'submitted' ? '已提交' : '草稿'}
        </span>
      </header>

      {error ? (
        <div className="m-alert m-alert--error" role="alert" data-testid="progress-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="m-alert m-alert--success" role="status" data-testid="progress-notice">
          {notice}
        </div>
      ) : null}

      <label className="m-field">
        <span className="m-field__label">措施进展</span>
        <textarea
          className="m-field__textarea"
          data-testid="progress-text"
          value={progressText}
          maxLength={PROGRESS_TEXT_MAX}
          placeholder="请填写措施进展"
          onChange={(e) => setProgressText(e.target.value)}
        />
        <span className="m-field__counter">
          {progressText.length}/{PROGRESS_TEXT_MAX}
        </span>
      </label>

      <label className="m-field">
        <span className="m-field__label">完成百分比</span>
        <input
          className="m-field__range"
          data-testid="progress-percent"
          type="range"
          min={0}
          max={100}
          step={1}
          value={progressPercent}
          onChange={(e) => setProgressPercent(Number(e.target.value))}
        />
        <span className="m-field__value">{progressPercent}%</span>
      </label>

      <footer className="m-page__actions">
        <button
          type="button"
          className="m-btn m-btn--secondary"
          data-testid="progress-save"
          disabled={busy}
          onClick={() => void handleSave()}
        >
          保存草稿
        </button>
        <button
          type="button"
          className="m-btn m-btn--primary"
          data-testid="progress-submit"
          disabled={busy}
          onClick={() => void handleSubmit()}
        >
          提交
        </button>
      </footer>
    </div>
  );
}

export default MobileImprovementProgress;
