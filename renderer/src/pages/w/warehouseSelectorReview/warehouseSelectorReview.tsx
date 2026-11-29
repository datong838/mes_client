import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-W-warehouseSelectorReview
 * 页面：选择仓库或待检区（仓库选择 / 待检区选择 + 复核）
 *
 * 说明：
 * - 本文件同时承载 handler（入参校验 + 编排）、service（业务逻辑）、repo（数据访问）。
 * - 数据访问通过类型化 HTTP 客户端接真 API（T-D2-api-client 约定），不做 mock。
 * - 所有对外错误均带明确错误码，便于上层展示与测试断言。
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type WarehouseKind = 'warehouse' | 'inspection';

export interface WarehouseOption {
  id: string;
  code: string;
  name: string;
  kind: WarehouseKind;
  enabled: boolean;
}

export interface ReviewSubmitPayload {
  kind: WarehouseKind;
  targetId: string;
  operator: string;
  requestId: string;
}

export interface ReviewSubmitResult {
  reviewId: string;
  kind: WarehouseKind;
  targetId: string;
  status: 'accepted' | 'duplicated';
}

export type ErrorCode =
  | 'INVALID_KIND'
  | 'INVALID_TARGET'
  | 'INVALID_OPERATOR'
  | 'INVALID_REQUEST_ID'
  | 'TARGET_NOT_FOUND'
  | 'TARGET_DISABLED'
  | 'HTTP_ERROR'
  | 'BAD_RESPONSE';

export class WarehouseSelectorError extends Error {
  public readonly code: ErrorCode;
  public readonly detail?: unknown;

  constructor(code: ErrorCode, message: string, detail?: unknown) {
    super(message);
    this.name = 'WarehouseSelectorError';
    this.code = code;
    this.detail = detail;
  }
}

/* ------------------------------------------------------------------ */
/* 类型化 HTTP 客户端（T-D2-api-client 约定）                          */
/* ------------------------------------------------------------------ */

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

/** 默认客户端：基于 fetch，接真 API。 */
export function createFetchHttpClient(baseUrl: string): HttpClient {
  const join = (path: string, query?: Record<string, string>): string => {
    const url = new URL(path, baseUrl);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        url.searchParams.set(k, v);
      }
    }
    return url.toString();
  };

  const parse = async <T,>(res: Response): Promise<T> => {
    if (!res.ok) {
      throw new WarehouseSelectorError('HTTP_ERROR', `HTTP ${res.status}`, { status: res.status });
    }
    let body: unknown;
    try {
      body = await res.json();
    } catch (err) {
      throw new WarehouseSelectorError('BAD_RESPONSE', '响应不是合法 JSON', err);
    }
    const env = body as ApiEnvelope<T>;
    if (!env || typeof env !== 'object' || typeof env.code !== 'number') {
      throw new WarehouseSelectorError('BAD_RESPONSE', '响应结构非法', body);
    }
    if (env.code !== 0) {
      throw new WarehouseSelectorError('HTTP_ERROR', env.message || '业务错误', env);
    }
    return env.data;
  };

  return {
    async get<T,>(path: string, query?: Record<string, string>): Promise<T> {
      const res = await fetch(join(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return parse<T>(res);
    },
    async post<T,>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      return parse<T>(res);
    },
  };
}

/* ------------------------------------------------------------------ */
/* repo：数据访问                                                      */
/* ------------------------------------------------------------------ */

export interface WarehouseRepo {
  listOptions(kind: WarehouseKind): Promise<WarehouseOption[]>;
  submitReview(payload: ReviewSubmitPayload): Promise<ReviewSubmitResult>;
}

export function createWarehouseRepo(http: HttpClient): WarehouseRepo {
  return {
    async listOptions(kind: WarehouseKind): Promise<WarehouseOption[]> {
      const data = await http.get<WarehouseOption[]>('/api/tnet/warehouse/options', { kind });
      if (!Array.isArray(data)) {
        throw new WarehouseSelectorError('BAD_RESPONSE', '仓库选项列表结构非法', data);
      }
      return data;
    },
    async submitReview(payload: ReviewSubmitPayload): Promise<ReviewSubmitResult> {
      const data = await http.post<ReviewSubmitResult>('/api/tnet/warehouse/review', payload);
      if (!data || typeof data.reviewId !== 'string') {
        throw new WarehouseSelectorError('BAD_RESPONSE', '复核结果结构非法', data);
      }
      return data;
    },
  };
}

/* ------------------------------------------------------------------ */
/* service：业务逻辑                                                   */
/* ------------------------------------------------------------------ */

export interface ReviewInput {
  kind: unknown;
  targetId: unknown;
  operator: unknown;
  requestId: unknown;
}

export interface WarehouseService {
  loadOptions(kind: unknown): Promise<WarehouseOption[]>;
  submitReview(input: ReviewInput): Promise<ReviewSubmitResult>;
}

const isNonEmptyString = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

const isWarehouseKind = (v: unknown): v is WarehouseKind => v === 'warehouse' || v === 'inspection';

export function createWarehouseService(repo: WarehouseRepo): WarehouseService {
  return {
    async loadOptions(kind: unknown): Promise<WarehouseOption[]> {
      if (!isWarehouseKind(kind)) {
        throw new WarehouseSelectorError('INVALID_KIND', 'kind 必须为 warehouse 或 inspection');
      }
      return repo.listOptions(kind);
    },

    async submitReview(input: ReviewInput): Promise<ReviewSubmitResult> {
      if (!isWarehouseKind(input.kind)) {
        throw new WarehouseSelectorError('INVALID_KIND', 'kind 必须为 warehouse 或 inspection');
      }
      if (!isNonEmptyString(input.targetId)) {
        throw new WarehouseSelectorError('INVALID_TARGET', 'targetId 不能为空');
      }
      if (!isNonEmptyString(input.operator)) {
        throw new WarehouseSelectorError('INVALID_OPERATOR', 'operator 不能为空');
      }
      if (!isNonEmptyString(input.requestId)) {
        throw new WarehouseSelectorError('INVALID_REQUEST_ID', 'requestId 不能为空');
      }

      const options = await repo.listOptions(input.kind);
      const target = options.find((o) => o.id === input.targetId);
      if (!target) {
        throw new WarehouseSelectorError('TARGET_NOT_FOUND', `目标不存在: ${input.targetId}`);
      }
      if (!target.enabled) {
        throw new WarehouseSelectorError('TARGET_DISABLED', `目标已停用: ${input.targetId}`);
      }

      return repo.submitReview({
        kind: input.kind,
        targetId: input.targetId,
        operator: input.operator.trim(),
        requestId: input.requestId.trim(),
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* handler：入参校验 + 编排（供 UI 与测试调用）                        */
/* ------------------------------------------------------------------ */

export interface WarehouseHandler {
  handleLoadOptions(kind: unknown): Promise<WarehouseOption[]>;
  handleSubmitReview(input: ReviewInput): Promise<ReviewSubmitResult>;
}

export function createWarehouseHandler(service: WarehouseService): WarehouseHandler {
  return {
    async handleLoadOptions(kind: unknown): Promise<WarehouseOption[]> {
      try {
        return await service.loadOptions(kind);
      } catch (err) {
        throw normalizeError(err);
      }
    },
    async handleSubmitReview(input: ReviewInput): Promise<ReviewSubmitResult> {
      try {
        return await service.submitReview(input);
      } catch (err) {
        throw normalizeError(err);
      }
    },
  };
}

function normalizeError(err: unknown): WarehouseSelectorError {
  if (err instanceof WarehouseSelectorError) {
    return err;
  }
  const message = err instanceof Error ? err.message : String(err);
  return new WarehouseSelectorError('HTTP_ERROR', message, err);
}

/* ------------------------------------------------------------------ */
/* 幂等：requestId 生成                                               */
/* ------------------------------------------------------------------ */

let seq = 0;
export function nextRequestId(prefix = 'wsr'): string {
  seq += 1;
  return `${prefix}-${Date.now()}-${seq}`;
}

/* ------------------------------------------------------------------ */
/* UI 组件                                                             */
/* ------------------------------------------------------------------ */

export interface WarehouseSelectorReviewProps {
  handler: WarehouseHandler;
  operator: string;
  initialKind?: WarehouseKind;
  onSubmitted?: (result: ReviewSubmitResult) => void;
}

export function WarehouseSelectorReview(props: WarehouseSelectorReviewProps): JSX.Element {
  const { handler, operator, initialKind = 'warehouse', onSubmitted } = props;

  const [kind, setKind] = useState<WarehouseKind>(initialKind);
  const [options, setOptions] = useState<WarehouseOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<ReviewSubmitResult | null>(null);

  const load = useCallback(
    async (nextKind: WarehouseKind): Promise<void> => {
      setLoading(true);
      setError('');
      setResult(null);
      try {
        const list = await handler.handleLoadOptions(nextKind);
        setOptions(list);
        setSelectedId('');
      } catch (err) {
        const e = normalizeError(err);
        setOptions([]);
        setError(`${e.code}: ${e.message}`);
      } finally {
        setLoading(false);
      }
    },
    [handler],
  );

  useEffect(() => {
    void load(kind);
  }, [kind, load]);

  const selected = useMemo(
    () => options.find((o) => o.id === selectedId) ?? null,
    [options, selectedId],
  );

  const onSubmit = useCallback(async (): Promise<void> => {
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await handler.handleSubmitReview({
        kind,
        targetId: selectedId,
        operator,
        requestId: nextRequestId(),
      });
      setResult(res);
      if (onSubmitted) {
        onSubmitted(res);
      }
    } catch (err) {
      const e = normalizeError(err);
      setError(`${e.code}: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  }, [handler, kind, selectedId, operator, submitting, onSubmitted]);

  return (
    <div className="warehouse-selector-review" data-testid="warehouse-selector-review">
      <header className="wsr-header">
        <h2>选择仓库或待检区</h2>
        <p className="wsr-subtitle">请选择目标并提交复核</p>
      </header>

      <section className="wsr-kind">
        <label>
          <input
            type="radio"
            name="wsr-kind"
            value="warehouse"
            checked={kind === 'warehouse'}
            onChange={() => setKind('warehouse')}
          />
          仓库
        </label>
        <label>
          <input
            type="radio"
            name="wsr-kind"
            value="inspection"
            checked={kind === 'inspection'}
            onChange={() => setKind('inspection')}
          />
          待检区
        </label>
      </section>

      <section className="wsr-list">
        {loading ? <div className="wsr-loading">加载中…</div> : null}
        {!loading && options.length === 0 ? <div className="wsr-empty">暂无可选项</div> : null}
        <ul>
          {options.map((opt) => (
            <li key={opt.id}>
              <label>
                <input
                  type="radio"
                  name="wsr-target"
                  value={opt.id}
                  checked={selectedId === opt.id}
                  disabled={!opt.enabled}
                  onChange={() => setSelectedId(opt.id)}
                />
                <span className="wsr-code">{opt.code}</span>
                <span className="wsr-name">{opt.name}</span>
                {!opt.enabled ? <span className="wsr-disabled">（停用）</span> : null}
              </label>
            </li>
          ))}
        </ul>
      </section>

      {error ? (
        <div className="wsr-error" role="alert">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="wsr-result" role="status">
          复核已提交：{result.reviewId}（{result.status}）
        </div>
      ) : null}

      <footer className="wsr-footer">
        <button
          type="button"
          className="wsr-submit"
          disabled={!selected || submitting}
          onClick={() => {
            void onSubmit();
          }}
        >
          {submitting ? '提交中…' : '提交复核'}
        </button>
      </footer>
    </div>
  );
}

export default WarehouseSelectorReview;
