import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-energyUsageDraft
 * API: D.page.energyUsageDraft (module TNET, domain page)
 *
 * 页面：能源用量草稿（Energy Usage Draft）
 * - 展示草稿列表（来自真 API）
 * - 支持新建草稿（幂等：同一 clientRequestId 重复提交只创建一次）
 * - 支持提交草稿（幂等：已提交的草稿再次提交返回同一结果）
 *
 * 依赖上游：T-D2-api-client 类型化 HTTP 客户端接真 API。
 * 这里通过注入的 httpClient 访问真 API，不做任何 mock。
 */

export interface HttpRequest {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface HttpResponse<T> {
  status: number;
  data: T;
}

export interface HttpClient {
  request<T>(req: HttpRequest): Promise<HttpResponse<T>>;
}

export interface EnergyUsageDraftItem {
  id: string;
  siteId: string;
  period: string;
  usageKwh: number;
  status: 'draft' | 'submitted';
  clientRequestId: string;
  createdAt: string;
}

export interface ListDraftsResponse {
  items: EnergyUsageDraftItem[];
  total: number;
}

export interface CreateDraftRequest {
  siteId: string;
  period: string;
  usageKwh: number;
  clientRequestId: string;
}

export interface CreateDraftResponse {
  item: EnergyUsageDraftItem;
  created: boolean;
}

export interface SubmitDraftResponse {
  item: EnergyUsageDraftItem;
  submitted: boolean;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INTERNAL';

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const API_BASE = '/api/tnet/energy/usage-drafts';

function mapStatusToErrorCode(status: number): ApiErrorCode {
  if (status === 400 || status === 422) return 'INVALID_ARGUMENT';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  return 'INTERNAL';
}

async function callApi<T>(
  client: HttpClient,
  req: HttpRequest,
): Promise<T> {
  const res = await client.request<T>(req);
  if (res.status >= 200 && res.status < 300) {
    return res.data;
  }
  const message =
    typeof res.data === 'object' && res.data !== null && 'message' in res.data
      ? String((res.data as { message: unknown }).message)
      : `request failed with status ${res.status}`;
  throw new ApiError(mapStatusToErrorCode(res.status), message, res.status);
}

/** 输入校验：siteId 非空、period 形如 YYYY-MM、usageKwh 为非负数、clientRequestId 非空 */
export function validateCreateDraftInput(
  input: CreateDraftRequest,
): string | null {
  if (!input.siteId || input.siteId.trim().length === 0) {
    return 'siteId 不能为空';
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.period)) {
    return 'period 必须为 YYYY-MM 格式';
  }
  if (!Number.isFinite(input.usageKwh) || input.usageKwh < 0) {
    return 'usageKwh 必须为非负数';
  }
  if (!input.clientRequestId || input.clientRequestId.trim().length === 0) {
    return 'clientRequestId 不能为空';
  }
  return null;
}

/** 生成幂等键（浏览器环境优先 crypto.randomUUID） */
export function newClientRequestId(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto && typeof g.crypto.randomUUID === 'function') {
    return g.crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export interface EnergyUsageDraftPageProps {
  httpClient: HttpClient;
}

export function EnergyUsageDraftPage(
  props: EnergyUsageDraftPageProps,
): React.ReactElement {
  const { httpClient } = props;
  const [items, setItems] = useState<EnergyUsageDraftItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [siteId, setSiteId] = useState<string>('');
  const [period, setPeriod] = useState<string>('');
  const [usageKwh, setUsageKwh] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await callApi<ListDraftsResponse>(httpClient, {
        method: 'GET',
        path: API_BASE,
      });
      setItems(data.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [httpClient]);

  useEffect(() => {
    void load();
  }, [load]);

  const onCreate = useCallback(async (): Promise<void> => {
    const parsedUsage = Number(usageKwh);
    const input: CreateDraftRequest = {
      siteId: siteId.trim(),
      period: period.trim(),
      usageKwh: parsedUsage,
      clientRequestId: newClientRequestId(),
    };
    const invalid = validateCreateDraftInput(input);
    if (invalid !== null) {
      setError(invalid);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const data = await callApi<CreateDraftResponse>(httpClient, {
        method: 'POST',
        path: API_BASE,
        body: input,
      });
      setItems((prev) => {
        const exists = prev.some((it) => it.id === data.item.id);
        return exists ? prev : [data.item, ...prev];
      });
      setSiteId('');
      setPeriod('');
      setUsageKwh('');
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败');
    } finally {
      setSubmitting(false);
    }
  }, [httpClient, siteId, period, usageKwh]);

  const onSubmitDraft = useCallback(
    async (id: string): Promise<void> => {
      setSubmitting(true);
      setError(null);
      try {
        const data = await callApi<SubmitDraftResponse>(httpClient, {
          method: 'POST',
          path: `${API_BASE}/${encodeURIComponent(id)}/submit`,
        });
        setItems((prev) =>
          prev.map((it) => (it.id === data.item.id ? data.item : it)),
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : '提交失败');
      } finally {
        setSubmitting(false);
      }
    },
    [httpClient],
  );

  const totalKwh = useMemo(
    () => items.reduce((sum, it) => sum + it.usageKwh, 0),
    [items],
  );

  return (
    <div className="page-energy-usage-draft" data-testid="energy-usage-draft-page">
      <header className="page-header">
        <h1>能源用量草稿</h1>
        <p className="page-subtitle">
          共 {items.length} 条草稿，合计 {totalKwh.toFixed(2)} kWh
        </p>
      </header>

      <section className="draft-form" aria-label="新建草稿">
        <label>
          站点 ID
          <input
            data-testid="input-site-id"
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            placeholder="site-001"
          />
        </label>
        <label>
          账期
          <input
            data-testid="input-period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="2024-06"
          />
        </label>
        <label>
          用量 (kWh)
          <input
            data-testid="input-usage"
            value={usageKwh}
            onChange={(e) => setUsageKwh(e.target.value)}
            placeholder="1200"
          />
        </label>
        <button
          type="button"
          data-testid="btn-create"
          disabled={submitting}
          onClick={() => void onCreate()}
        >
          新建草稿
        </button>
      </section>

      {error !== null ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="loading">加载中…</div>
      ) : (
        <table className="draft-table" data-testid="draft-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>站点</th>
              <th>账期</th>
              <th>用量 (kWh)</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} data-testid={`row-${it.id}`}>
                <td>{it.id}</td>
                <td>{it.siteId}</td>
                <td>{it.period}</td>
                <td>{it.usageKwh.toFixed(2)}</td>
                <td>{it.status === 'draft' ? '草稿' : '已提交'}</td>
                <td>
                  {it.status === 'draft' ? (
                    <button
                      type="button"
                      data-testid={`btn-submit-${it.id}`}
                      disabled={submitting}
                      onClick={() => void onSubmitDraft(it.id)}
                    >
                      提交
                    </button>
                  ) : (
                    <span>—</span>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} data-testid="empty-row">
                  暂无草稿
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default EnergyUsageDraftPage;
