import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-engineeringReview
 * API: D.page.engineeringReview (module TNET, domain page)
 * A-01 工程包资料查看
 *
 * 页面通过类型化 HTTP 客户端调用真实后端接口（不 mock）。
 * 后端接口约定来自上游 T-engineering.bomRevision.get：
 *   GET /api/engineering/bomRevision/get?packageId=<id>
 * 返回工程包资料（BOM 修订 + 资料清单）。
 */

export interface EngineeringPackageMaterial {
  id: string;
  name: string;
  type: string;
  revision: string;
  updatedAt: string;
  sizeBytes: number;
}

export interface EngineeringPackageDetail {
  packageId: string;
  packageName: string;
  owner: string;
  status: 'draft' | 'reviewing' | 'approved' | 'rejected';
  updatedAt: string;
  materials: EngineeringPackageMaterial[];
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<ApiResult<T>>;
}

/** 默认客户端：走 renderer 内注入的 fetch（真实网络请求，不 mock）。 */
export function createDefaultHttpClient(): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<ApiResult<T>> {
      const qs = query
        ? '?' +
          Object.entries(query)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
            .join('&')
        : '';
      try {
        const res = await fetch(`${path}${qs}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        const body = (await res.json()) as unknown;
        if (!res.ok) {
          const err = body as Partial<ApiError>;
          return {
            ok: false,
            error: {
              code: typeof err.code === 'string' ? err.code : `HTTP_${res.status}`,
              message: typeof err.message === 'string' ? err.message : `请求失败(${res.status})`,
            },
          };
        }
        return { ok: true, data: body as T };
      } catch (e) {
        return {
          ok: false,
          error: { code: 'NETWORK_ERROR', message: e instanceof Error ? e.message : '网络异常' },
        };
      }
    },
  };
}

/** 入参校验：packageId 必填且为合法标识。 */
export function validatePackageId(packageId: string): ApiError | null {
  if (typeof packageId !== 'string' || packageId.trim().length === 0) {
    return { code: 'INVALID_PACKAGE_ID', message: '工程包 ID 不能为空' };
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(packageId.trim())) {
    return { code: 'INVALID_PACKAGE_ID', message: '工程包 ID 格式非法' };
  }
  return null;
}

/** service：加载工程包资料（含入参校验 + 错误码归一）。 */
export async function loadEngineeringPackage(
  client: HttpClient,
  packageId: string,
): Promise<ApiResult<EngineeringPackageDetail>> {
  const invalid = validatePackageId(packageId);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const res = await client.get<EngineeringPackageDetail>('/api/engineering/bomRevision/get', {
    packageId: packageId.trim(),
  });
  if (!res.ok) {
    return res;
  }
  const data = res.data;
  if (!data || typeof data.packageId !== 'string' || !Array.isArray(data.materials)) {
    return { ok: false, error: { code: 'INVALID_RESPONSE', message: '服务端返回数据格式非法' } };
  }
  return { ok: true, data };
}

const STATUS_LABEL: Record<EngineeringPackageDetail['status'], string> = {
  draft: '草稿',
  reviewing: '评审中',
  approved: '已通过',
  rejected: '已驳回',
};

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface EngineeringReviewPageProps {
  /** 由路由/壳层注入的工程包 ID。 */
  packageId: string;
  /** 可注入的 HTTP 客户端，默认使用真实 fetch 客户端。 */
  client?: HttpClient;
}

export function EngineeringReviewPage(props: EngineeringReviewPageProps): React.ReactElement {
  const { packageId } = props;
  const client = useMemo<HttpClient>(() => props.client ?? createDefaultHttpClient(), [props.client]);

  const [state, setState] = useState<
    | { phase: 'idle' }
    | { phase: 'loading' }
    | { phase: 'error'; error: ApiError }
    | { phase: 'ready'; data: EngineeringPackageDetail }
  >({ phase: 'idle' });

  const load = useCallback(async () => {
    setState({ phase: 'loading' });
    const res = await loadEngineeringPackage(client, packageId);
    if (res.ok) {
      setState({ phase: 'ready', data: res.data });
    } else {
      setState({ phase: 'error', error: res.error });
    }
  }, [client, packageId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="engineering-review-page" data-testid="engineering-review-page">
      <header className="engineering-review-page__header">
        <h1>工程包资料查看</h1>
        <button type="button" onClick={() => void load()} disabled={state.phase === 'loading'}>
          刷新
        </button>
      </header>

      {state.phase === 'loading' && (
        <div className="engineering-review-page__loading" data-testid="loading">
          加载中…
        </div>
      )}

      {state.phase === 'error' && (
        <div className="engineering-review-page__error" data-testid="error" role="alert">
          <span>[{state.error.code}]</span> {state.error.message}
        </div>
      )}

      {state.phase === 'ready' && (
        <section className="engineering-review-page__body">
          <dl className="engineering-review-page__meta">
            <dt>工程包</dt>
            <dd data-testid="package-name">{state.data.packageName}</dd>
            <dt>负责人</dt>
            <dd data-testid="package-owner">{state.data.owner}</dd>
            <dt>状态</dt>
            <dd data-testid="package-status">{STATUS_LABEL[state.data.status] ?? state.data.status}</dd>
            <dt>更新时间</dt>
            <dd data-testid="package-updated-at">{state.data.updatedAt}</dd>
          </dl>

          <table className="engineering-review-page__materials">
            <thead>
              <tr>
                <th>资料名称</th>
                <th>类型</th>
                <th>版本</th>
                <th>大小</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.data.materials.length === 0 ? (
                <tr>
                  <td colSpan={5} data-testid="materials-empty">
                    暂无资料
                  </td>
                </tr>
              ) : (
                state.data.materials.map((m) => (
                  <tr key={m.id} data-testid={`material-${m.id}`}>
                    <td>{m.name}</td>
                    <td>{m.type}</td>
                    <td>{m.revision}</td>
                    <td>{formatSize(m.sizeBytes)}</td>
                    <td>{m.updatedAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

export default EngineeringReviewPage;
