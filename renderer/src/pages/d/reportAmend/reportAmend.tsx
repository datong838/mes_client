import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-reportAmend
 * API: D.page.reportAmend (module TNET, domain page)
 *
 * 页面：查看报工更正草稿
 * - 通过类型化 HTTP 客户端接真 API（不 mock）
 * - handler 层：入参校验 + 编排；service 层：业务规则；repo 层：数据访问
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface ReportAmendDraftLine {
  lineId: string;
  workOrderNo: string;
  operationNo: string;
  operatorId: string;
  reportedQty: number;
  amendedQty: number;
  unit: string;
  reason: string;
  amendedAt: string;
}

export interface ReportAmendDraft {
  draftId: string;
  status: 'DRAFT' | 'SUBMITTED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
  lines: ReportAmendDraftLine[];
}

export interface ReportAmendQuery {
  draftId: string;
}

export type ReportAmendErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR'
  | 'INTERNAL_ERROR';

export interface ReportAmendError {
  code: ReportAmendErrorCode;
  message: string;
}

export type ReportAmendResult =
  | { ok: true; data: ReportAmendDraft }
  | { ok: false; error: ReportAmendError };

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（上游 T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

/** 默认客户端：走 renderer 注入的全局 fetch 桥（接真 API，不 mock）。 */
export function createDefaultHttpClient(): HttpClient {
  const baseUrl =
    (typeof globalThis !== 'undefined' &&
      (globalThis as { __TNET_API_BASE__?: string }).__TNET_API_BASE__) ||
    '/api';

  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const qs = query
        ? '?' +
          Object.entries(query)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
            .join('&')
        : '';
      const res = await fetch(`${baseUrl}${path}${qs}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// repo 层：数据访问
// ---------------------------------------------------------------------------

export interface ReportAmendRepo {
  fetchDraft(draftId: string): Promise<ReportAmendDraft>;
}

export function createReportAmendRepo(http: HttpClient): ReportAmendRepo {
  return {
    async fetchDraft(draftId: string): Promise<ReportAmendDraft> {
      return http.get<ReportAmendDraft>('/tnet/page/reportAmend/draft', {
        draftId,
      });
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

export interface ReportAmendService {
  loadDraft(query: ReportAmendQuery): Promise<ReportAmendResult>;
}

export function createReportAmendService(repo: ReportAmendRepo): ReportAmendService {
  return {
    async loadDraft(query: ReportAmendQuery): Promise<ReportAmendResult> {
      try {
        const draft = await repo.fetchDraft(query.draftId);
        if (!draft || typeof draft.draftId !== 'string') {
          return {
            ok: false,
            error: { code: 'INTERNAL_ERROR', message: '服务端返回数据格式非法' },
          };
        }
        return { ok: true, data: draft };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (/HTTP 404/.test(message)) {
          return { ok: false, error: { code: 'NOT_FOUND', message: '报工更正草稿不存在' } };
        }
        if (/HTTP 409/.test(message)) {
          return { ok: false, error: { code: 'CONFLICT', message: '草稿状态冲突' } };
        }
        if (/HTTP 4\d\d/.test(message)) {
          return { ok: false, error: { code: 'INVALID_ARGUMENT', message } };
        }
        return { ok: false, error: { code: 'NETWORK_ERROR', message } };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export interface ReportAmendHandler {
  handle(rawQuery: Record<string, unknown>): Promise<ReportAmendResult>;
}

export function validateQuery(raw: Record<string, unknown>):
  | { ok: true; query: ReportAmendQuery }
  | { ok: false; error: ReportAmendError } {
  const draftId = raw['draftId'];
  if (typeof draftId !== 'string' || draftId.trim().length === 0) {
    return {
      ok: false,
      error: { code: 'INVALID_ARGUMENT', message: 'draftId 必须为非空字符串' },
    };
  }
  if (draftId.length > 128) {
    return {
      ok: false,
      error: { code: 'INVALID_ARGUMENT', message: 'draftId 长度不得超过 128' },
    };
  }
  return { ok: true, query: { draftId: draftId.trim() } };
}

export function createReportAmendHandler(service: ReportAmendService): ReportAmendHandler {
  return {
    async handle(rawQuery: Record<string, unknown>): Promise<ReportAmendResult> {
      const validated = validateQuery(rawQuery);
      if (!validated.ok) {
        return { ok: false, error: validated.error };
      }
      return service.loadDraft(validated.query);
    },
  };
}

// ---------------------------------------------------------------------------
// 幂等：同一 draftId 的并发/重复请求合并
// ---------------------------------------------------------------------------

export function createIdempotentHandler(handler: ReportAmendHandler): ReportAmendHandler {
  const inflight = new Map<string, Promise<ReportAmendResult>>();
  return {
    handle(rawQuery: Record<string, unknown>): Promise<ReportAmendResult> {
      const validated = validateQuery(rawQuery);
      if (!validated.ok) {
        return Promise.resolve({ ok: false, error: validated.error });
      }
      const key = validated.query.draftId;
      const existing = inflight.get(key);
      if (existing) {
        return existing;
      }
      const p = handler.handle(rawQuery).finally(() => {
        inflight.delete(key);
      });
      inflight.set(key, p);
      return p;
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ReportAmendPageProps {
  handler?: ReportAmendHandler;
  initialDraftId?: string;
}

export function ReportAmendPage(props: ReportAmendPageProps): React.ReactElement {
  const handler = useMemo<ReportAmendHandler>(() => {
    if (props.handler) return props.handler;
    const http = createDefaultHttpClient();
    const repo = createReportAmendRepo(http);
    const service = createReportAmendService(repo);
    return createIdempotentHandler(createReportAmendHandler(service));
  }, [props.handler]);

  const [draftId, setDraftId] = useState<string>(props.initialDraftId ?? '');
  const [draft, setDraft] = useState<ReportAmendDraft | null>(null);
  const [error, setError] = useState<ReportAmendError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(
    async (id: string): Promise<void> => {
      setLoading(true);
      setError(null);
      const result = await handler.handle({ draftId: id });
      if (result.ok) {
        setDraft(result.data);
      } else {
        setDraft(null);
        setError(result.error);
      }
      setLoading(false);
    },
    [handler],
  );

  useEffect(() => {
    if (props.initialDraftId && props.initialDraftId.trim().length > 0) {
      void load(props.initialDraftId);
    }
  }, [props.initialDraftId, load]);

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      void load(draftId);
    },
    [draftId, load],
  );

  return (
    <div className="tnet-page tnet-report-amend" data-testid="report-amend-page">
      <header className="tnet-page__header">
        <h1>查看报工更正草稿</h1>
      </header>

      <form className="tnet-page__query" onSubmit={onSubmit}>
        <label htmlFor="report-amend-draft-id">草稿编号</label>
        <input
          id="report-amend-draft-id"
          name="draftId"
          value={draftId}
          onChange={(e) => setDraftId(e.target.value)}
          placeholder="请输入草稿编号"
          data-testid="draft-id-input"
        />
        <button type="submit" disabled={loading} data-testid="load-button">
          {loading ? '加载中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="tnet-page__error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {draft ? (
        <section className="tnet-page__content" data-testid="draft-content">
          <dl className="tnet-draft__meta">
            <dt>草稿编号</dt>
            <dd data-testid="draft-id">{draft.draftId}</dd>
            <dt>状态</dt>
            <dd data-testid="draft-status">{statusLabel(draft.status)}</dd>
            <dt>创建时间</dt>
            <dd>{draft.createdAt}</dd>
            <dt>更新时间</dt>
            <dd>{draft.updatedAt}</dd>
          </dl>

          <table className="tnet-draft__lines">
            <thead>
              <tr>
                <th>工单号</th>
                <th>工序号</th>
                <th>操作员</th>
                <th>原报工数量</th>
                <th>更正数量</th>
                <th>单位</th>
                <th>更正原因</th>
                <th>更正时间</th>
              </tr>
            </thead>
            <tbody>
              {draft.lines.map((line) => (
                <tr key={line.lineId} data-testid={`line-${line.lineId}`}>
                  <td>{line.workOrderNo}</td>
                  <td>{line.operationNo}</td>
                  <td>{line.operatorId}</td>
                  <td>{line.reportedQty}</td>
                  <td>{line.amendedQty}</td>
                  <td>{line.unit}</td>
                  <td>{line.reason}</td>
                  <td>{line.amendedAt}</td>
                </tr>
              ))}
              {draft.lines.length === 0 ? (
                <tr>
                  <td colSpan={8}>暂无更正明细</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}

export default ReportAmendPage;
