import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-energySharing
 * API: D.page.energySharing (module TNET, domain page)
 *
 * 页面：能源共享（Energy Sharing）
 * - 展示可共享能源额度列表（来自 T-energy.allocateApproved 真 API）
 * - 支持发起共享请求（幂等：同一 requestId 重复提交返回同一结果）
 * - 输入校验 + 明确错误码
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type EnergyShareStatus = 'available' | 'allocated' | 'shared' | 'revoked';

export interface EnergyShareItem {
  id: string;
  siteId: string;
  siteName: string;
  energyKwh: number;
  status: EnergyShareStatus;
  updatedAt: string;
}

export interface EnergyShareListResponse {
  items: EnergyShareItem[];
  total: number;
}

export interface CreateShareRequest {
  requestId: string;
  sourceId: string;
  targetSiteId: string;
  energyKwh: number;
}

export interface CreateShareResponse {
  shareId: string;
  requestId: string;
  status: EnergyShareStatus;
  energyKwh: number;
  createdAt: string;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UPSTREAM_ERROR'
  | 'NETWORK_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export class EnergySharingError extends Error {
  public readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'EnergySharingError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface EnergySharingApi {
  listShares(): Promise<EnergyShareListResponse>;
  createShare(req: CreateShareRequest): Promise<CreateShareResponse>;
}

const API_BASE = '/api/tnet/energy-sharing';

export function createEnergySharingApi(http: HttpClient): EnergySharingApi {
  return {
    async listShares(): Promise<EnergyShareListResponse> {
      const res = await http.get<EnergyShareListResponse>(`${API_BASE}/shares`);
      if (!res || !Array.isArray(res.items)) {
        throw new EnergySharingError('UPSTREAM_ERROR', 'invalid list response');
      }
      return res;
    },
    async createShare(req: CreateShareRequest): Promise<CreateShareResponse> {
      const res = await http.post<CreateShareResponse>(`${API_BASE}/shares`, req);
      if (!res || typeof res.shareId !== 'string') {
        throw new EnergySharingError('UPSTREAM_ERROR', 'invalid create response');
      }
      return res;
    },
  };
}

/** 默认 fetch 客户端（浏览器/Electron renderer 环境） */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const doFetch = async (path: string, init: RequestInit): Promise<unknown> => {
    let resp: Response;
    try {
      resp = await fetch(`${baseUrl}${path}`, init);
    } catch (e) {
      throw new EnergySharingError(
        'NETWORK_ERROR',
        e instanceof Error ? e.message : 'network error',
      );
    }
    const text = await resp.text();
    let body: unknown = undefined;
    if (text.length > 0) {
      try {
        body = JSON.parse(text);
      } catch {
        body = undefined;
      }
    }
    if (!resp.ok) {
      const errBody = body as { code?: ApiErrorCode; message?: string } | undefined;
      const code: ApiErrorCode = errBody?.code ?? 'UPSTREAM_ERROR';
      throw new EnergySharingError(code, errBody?.message ?? `HTTP ${resp.status}`);
    }
    return body;
  };

  return {
    async get<T>(path: string): Promise<T> {
      return (await doFetch(path, { method: 'GET' })) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      return (await doFetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export interface ValidationResult {
  ok: boolean;
  error?: ApiError;
}

export function validateCreateShare(input: Partial<CreateShareRequest>): ValidationResult {
  if (!input.requestId || typeof input.requestId !== 'string' || input.requestId.trim() === '') {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: 'requestId is required' } };
  }
  if (!input.sourceId || typeof input.sourceId !== 'string') {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: 'sourceId is required' } };
  }
  if (!input.targetSiteId || typeof input.targetSiteId !== 'string') {
    return { ok: false, error: { code: 'INVALID_ARGUMENT', message: 'targetSiteId is required' } };
  }
  if (input.sourceId === input.targetSiteId) {
    return {
      ok: false,
      error: { code: 'INVALID_ARGUMENT', message: 'source and target must differ' },
    };
  }
  if (
    typeof input.energyKwh !== 'number' ||
    !Number.isFinite(input.energyKwh) ||
    input.energyKwh <= 0
  ) {
    return {
      ok: false,
      error: { code: 'INVALID_ARGUMENT', message: 'energyKwh must be a positive number' },
    };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 幂等提交（service 层职责）
// ---------------------------------------------------------------------------

export class IdempotentShareService {
  private readonly inflight = new Map<string, Promise<CreateShareResponse>>();
  private readonly completed = new Map<string, CreateShareResponse>();

  constructor(private readonly api: EnergySharingApi) {}

  async submit(req: CreateShareRequest): Promise<CreateShareResponse> {
    const cached = this.completed.get(req.requestId);
    if (cached) {
      return cached;
    }
    const pending = this.inflight.get(req.requestId);
    if (pending) {
      return pending;
    }
    const p = this.api
      .createShare(req)
      .then((res) => {
        this.completed.set(req.requestId, res);
        this.inflight.delete(req.requestId);
        return res;
      })
      .catch((e: unknown) => {
        this.inflight.delete(req.requestId);
        throw e;
      });
    this.inflight.set(req.requestId, p);
    return p;
  }
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface EnergySharingPageProps {
  api?: EnergySharingApi;
}

export function EnergySharingPage(props: EnergySharingPageProps): JSX.Element {
  const api = useMemo<EnergySharingApi>(() => {
    if (props.api) return props.api;
    return createEnergySharingApi(createFetchHttpClient());
  }, [props.api]);

  const service = useMemo(() => new IdempotentShareService(api), [api]);

  const [items, setItems] = useState<EnergyShareItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');
  const [targetSiteId, setTargetSiteId] = useState<string>('');
  const [energyKwh, setEnergyKwh] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<CreateShareResponse | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listShares();
      setItems(res.items);
    } catch (e) {
      setError(toApiError(e));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (ev: React.FormEvent<HTMLFormElement>): Promise<void> => {
      ev.preventDefault();
      setError(null);
      setLastResult(null);

      const parsedKwh = Number(energyKwh);
      const req: CreateShareRequest = {
        requestId: makeRequestId(),
        sourceId: selectedId,
        targetSiteId,
        energyKwh: parsedKwh,
      };
      const v = validateCreateShare(req);
      if (!v.ok && v.error) {
        setError(v.error);
        return;
      }
      setSubmitting(true);
      try {
        const res = await service.submit(req);
        setLastResult(res);
        await load();
      } catch (e) {
        setError(toApiError(e));
      } finally {
        setSubmitting(false);
      }
    },
    [energyKwh, selectedId, targetSiteId, service, load],
  );

  return (
    <div className="page-energy-sharing" data-testid="page-energy-sharing">
      <header className="page-header">
        <h1>能源共享</h1>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="share-list">
        <h2>可共享额度</h2>
        {items.length === 0 && !loading ? (
          <p className="empty">暂无数据</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>站点</th>
                <th>额度(kWh)</th>
                <th>状态</th>
                <th>更新时间</th>
                <th>选择</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} data-testid={`row-${it.id}`}>
                  <td>{it.siteName}</td>
                  <td>{it.energyKwh}</td>
                  <td>{statusLabel(it.status)}</td>
                  <td>{it.updatedAt}</td>
                  <td>
                    <input
                      type="radio"
                      name="source"
                      checked={selectedId === it.id}
                      onChange={() => setSelectedId(it.id)}
                      aria-label={`select-${it.id}`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="share-form">
        <h2>发起共享</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            目标站点
            <input
              type="text"
              value={targetSiteId}
              onChange={(e) => setTargetSiteId(e.target.value)}
              placeholder="target site id"
            />
          </label>
          <label>
            共享额度(kWh)
            <input
              type="number"
              value={energyKwh}
              onChange={(e) => setEnergyKwh(e.target.value)}
              placeholder="0"
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>
        {lastResult ? (
          <div className="result" data-testid="share-result">
            共享成功：{lastResult.shareId}（{lastResult.energyKwh} kWh）
          </div>
        ) : null}
      </section>
    </div>
  );
}

function toApiError(e: unknown): ApiError {
  if (e instanceof EnergySharingError) {
    return { code: e.code, message: e.message };
  }
  if (e instanceof Error) {
    return { code: 'UPSTREAM_ERROR', message: e.message };
  }
  return { code: 'UPSTREAM_ERROR', message: 'unknown error' };
}

let requestCounter = 0;
export function makeRequestId(): string {
  requestCounter += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `req-${Date.now()}-${requestCounter}-${rand}`;
}

export default EnergySharingPage;
