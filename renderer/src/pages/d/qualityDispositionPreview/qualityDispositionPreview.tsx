import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-qualityDispositionPreview
 * API: D.page.qualityDispositionPreview (module TNET, domain page)
 *
 * 页面：查看质量处置建议。
 * 数据来源：类型化 HTTP 客户端（T-D2-api-client）接真 API，不 mock。
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 API 约定对齐）
// ---------------------------------------------------------------------------

export type DispositionAction = 'accept' | 'rework' | 'scrap' | 'return';

export interface QualityDispositionSuggestion {
  readonly id: string;
  readonly caseId: string;
  readonly action: DispositionAction;
  readonly reason: string;
  readonly confidence: number;
  readonly createdAt: string;
}

export interface QualityDispositionPreviewResponse {
  readonly caseId: string;
  readonly suggestions: readonly QualityDispositionSuggestion[];
}

export interface ApiErrorShape {
  readonly code: string;
  readonly message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 输入校验 + 错误码
// ---------------------------------------------------------------------------

export const ERROR_CODES = {
  INVALID_CASE_ID: 'E_INVALID_CASE_ID',
  INVALID_RESPONSE: 'E_INVALID_RESPONSE',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

const CASE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export interface ValidationResult {
  readonly ok: boolean;
  readonly code?: ErrorCode;
  readonly message?: string;
}

export function validateCaseId(raw: unknown): ValidationResult {
  if (typeof raw !== 'string') {
    return { ok: false, code: ERROR_CODES.INVALID_CASE_ID, message: 'caseId 必须为字符串' };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: ERROR_CODES.INVALID_CASE_ID, message: 'caseId 不能为空' };
  }
  if (!CASE_ID_PATTERN.test(trimmed)) {
    return {
      ok: false,
      code: ERROR_CODES.INVALID_CASE_ID,
      message: 'caseId 仅允许字母、数字、下划线与连字符，长度 1-64',
    };
  }
  return { ok: true };
}

function isSuggestion(value: unknown): value is QualityDispositionSuggestion {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.caseId === 'string' &&
    typeof v.action === 'string' &&
    typeof v.reason === 'string' &&
    typeof v.confidence === 'number' &&
    typeof v.createdAt === 'string'
  );
}

function isPreviewResponse(value: unknown): value is QualityDispositionPreviewResponse {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.caseId !== 'string') return false;
  if (!Array.isArray(v.suggestions)) return false;
  return v.suggestions.every(isSuggestion);
}

// ---------------------------------------------------------------------------
// Service 层：业务编排（校验 + 调用 API + 响应校验）
// ---------------------------------------------------------------------------

export interface LoadPreviewResult {
  readonly ok: boolean;
  readonly data?: QualityDispositionPreviewResponse;
  readonly code?: ErrorCode;
  readonly message?: string;
}

export async function loadDispositionPreview(
  client: TypedHttpClient,
  caseId: string,
): Promise<LoadPreviewResult> {
  const validation = validateCaseId(caseId);
  if (!validation.ok) {
    return { ok: false, code: validation.code, message: validation.message };
  }
  try {
    const raw = await client.get<unknown>('/tnet/quality/disposition-preview', {
      caseId: caseId.trim(),
    });
    if (!isPreviewResponse(raw)) {
      return {
        ok: false,
        code: ERROR_CODES.INVALID_RESPONSE,
        message: '服务端返回结构不符合约定',
      };
    }
    return { ok: true, data: raw };
  } catch (err) {
    if (err instanceof ApiError) {
      return { ok: false, code: ERROR_CODES.NETWORK, message: err.message };
    }
    const message = err instanceof Error ? err.message : '未知错误';
    return { ok: false, code: ERROR_CODES.UNKNOWN, message };
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

const ACTION_LABELS: Record<DispositionAction, string> = {
  accept: '接收',
  rework: '返工',
  scrap: '报废',
  return: '退货',
};

export function actionLabel(action: DispositionAction): string {
  return ACTION_LABELS[action] ?? action;
}

export function formatConfidence(confidence: number): string {
  const clamped = Math.max(0, Math.min(1, confidence));
  return `${Math.round(clamped * 100)}%`;
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface QualityDispositionPreviewProps {
  readonly client: TypedHttpClient;
  readonly initialCaseId?: string;
}

export function QualityDispositionPreview(
  props: QualityDispositionPreviewProps,
): React.ReactElement {
  const { client, initialCaseId = '' } = props;
  const [caseId, setCaseId] = useState<string>(initialCaseId);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<QualityDispositionPreviewResponse | null>(null);

  const fetchPreview = useCallback(
    async (targetCaseId: string): Promise<void> => {
      setLoading(true);
      setError(null);
      const result = await loadDispositionPreview(client, targetCaseId);
      if (result.ok && result.data) {
        setData(result.data);
      } else {
        setData(null);
        setError(`${result.code ?? ERROR_CODES.UNKNOWN}: ${result.message ?? '加载失败'}`);
      }
      setLoading(false);
    },
    [client],
  );

  useEffect(() => {
    if (initialCaseId.trim().length > 0) {
      void fetchPreview(initialCaseId);
    }
  }, [initialCaseId, fetchPreview]);

  const onSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      void fetchPreview(caseId);
    },
    [caseId, fetchPreview],
  );

  const suggestions = useMemo<readonly QualityDispositionSuggestion[]>(
    () => data?.suggestions ?? [],
    [data],
  );

  return (
    <div className="quality-disposition-preview" data-testid="quality-disposition-preview">
      <header className="quality-disposition-preview__header">
        <h1>质量处置建议</h1>
        <p className="quality-disposition-preview__subtitle">
          输入质量案例编号，查看系统给出的处置建议。
        </p>
      </header>

      <form className="quality-disposition-preview__form" onSubmit={onSubmit}>
        <label htmlFor="caseId">质量案例编号</label>
        <input
          id="caseId"
          name="caseId"
          type="text"
          value={caseId}
          placeholder="例如 QC-2024-0001"
          onChange={(e) => setCaseId(e.target.value)}
          aria-invalid={error !== null}
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询建议'}
        </button>
      </form>

      {error !== null && (
        <div className="quality-disposition-preview__error" role="alert" data-testid="error">
          {error}
        </div>
      )}

      {loading && (
        <div className="quality-disposition-preview__loading" data-testid="loading">
          正在加载…
        </div>
      )}

      {!loading && data !== null && (
        <section className="quality-disposition-preview__result" data-testid="result">
          <h2>案例 {data.caseId} 的处置建议</h2>
          {suggestions.length === 0 ? (
            <p className="quality-disposition-preview__empty" data-testid="empty">
              暂无处置建议。
            </p>
          ) : (
            <table className="quality-disposition-preview__table">
              <thead>
                <tr>
                  <th>处置动作</th>
                  <th>理由</th>
                  <th>置信度</th>
                  <th>生成时间</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.map((s) => (
                  <tr key={s.id} data-testid={`suggestion-${s.id}`}>
                    <td>{actionLabel(s.action)}</td>
                    <td>{s.reason}</td>
                    <td>{formatConfidence(s.confidence)}</td>
                    <td>{s.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}

export default QualityDispositionPreview;
