import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.purchaseArrivalDifferenceWorkspace
 * 页面：核对本批到货差异
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - GET  /api/tnet/purchase/arrival-difference?batchNo=...  拉取本批到货差异明细
 *  - POST /api/tnet/purchase/arrival-difference/resolve     提交差异处理结论（幂等：以 diffId 为幂等键）
 */

export interface ArrivalDifferenceRow {
  diffId: string;
  batchNo: string;
  purchaseOrderNo: string;
  materialCode: string;
  materialName: string;
  unit: string;
  expectedQty: number;
  arrivedQty: number;
  differenceQty: number;
  status: 'PENDING' | 'RESOLVED';
  remark?: string;
}

export interface ResolveDifferencePayload {
  diffId: string;
  batchNo: string;
  resolution: 'ACCEPT' | 'REJECT' | 'PARTIAL';
  remark?: string;
}

export interface ResolveDifferenceResult {
  diffId: string;
  status: 'PENDING' | 'RESOLVED';
  resolvedAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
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

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 默认基于 fetch 的类型化客户端（接真 API）。 */
export function createFetchHttpClient(baseUrl = ''): HttpClientLike {
  const buildUrl = (path: string, query?: Record<string, string>): string => {
    const url = `${baseUrl}${path}`;
    if (!query) {
      return url;
    }
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      params.set(k, v);
    }
    const qs = params.toString();
    return qs.length > 0 ? `${url}?${qs}` : url;
  };

  const parse = async <T,>(res: Response): Promise<T> => {
    const text = await res.text();
    let body: unknown = undefined;
    if (text.length > 0) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = text;
      }
    }
    if (!res.ok) {
      const err = body as Partial<ApiErrorShape> | undefined;
      throw new ApiError(
        typeof err?.code === 'string' ? err.code : `HTTP_${res.status}`,
        typeof err?.message === 'string' ? err.message : `请求失败(${res.status})`,
        res.status,
      );
    }
    return body as T;
  };

  return {
    async get<T,>(path: string, query?: Record<string, string>): Promise<T> {
      const res = await fetch(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return parse<T>(res);
    },
    async post<T,>(path: string, body: unknown): Promise<T> {
      const res = await fetch(buildUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      return parse<T>(res);
    },
  };
}

/* ------------------------------ 校验层 ------------------------------ */

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validateBatchNo(batchNo: string): ValidationResult {
  const trimmed = batchNo.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: 'INVALID_BATCH_NO', message: '批次号不能为空' };
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(trimmed)) {
    return { ok: false, code: 'INVALID_BATCH_NO', message: '批次号格式非法（仅允许字母数字下划线中划线，长度1-64）' };
  }
  return { ok: true };
}

export function validateResolvePayload(payload: ResolveDifferencePayload): ValidationResult {
  if (typeof payload.diffId !== 'string' || payload.diffId.trim().length === 0) {
    return { ok: false, code: 'INVALID_DIFF_ID', message: '差异ID不能为空' };
  }
  const batchCheck = validateBatchNo(payload.batchNo);
  if (!batchCheck.ok) {
    return batchCheck;
  }
  if (payload.resolution !== 'ACCEPT' && payload.resolution !== 'REJECT' && payload.resolution !== 'PARTIAL') {
    return { ok: false, code: 'INVALID_RESOLUTION', message: '处理结论非法' };
  }
  if (payload.remark !== undefined && payload.remark.length > 500) {
    return { ok: false, code: 'INVALID_REMARK', message: '备注长度不能超过500' };
  }
  return { ok: true };
}

/* ------------------------------ 服务层 ------------------------------ */

export interface ArrivalDifferenceService {
  fetchDifferences(batchNo: string): Promise<ArrivalDifferenceRow[]>;
  resolveDifference(payload: ResolveDifferencePayload): Promise<ResolveDifferenceResult>;
}

export function createArrivalDifferenceService(http: HttpClientLike): ArrivalDifferenceService {
  return {
    async fetchDifferences(batchNo: string): Promise<ArrivalDifferenceRow[]> {
      const check = validateBatchNo(batchNo);
      if (!check.ok) {
        throw new ApiError(check.code ?? 'INVALID_BATCH_NO', check.message ?? '参数非法', 400);
      }
      const res = await http.get<{ items: ArrivalDifferenceRow[] }>(
        '/api/tnet/purchase/arrival-difference',
        { batchNo: batchNo.trim() },
      );
      return Array.isArray(res.items) ? res.items : [];
    },
    async resolveDifference(payload: ResolveDifferencePayload): Promise<ResolveDifferenceResult> {
      const check = validateResolvePayload(payload);
      if (!check.ok) {
        throw new ApiError(check.code ?? 'INVALID_PAYLOAD', check.message ?? '参数非法', 400);
      }
      return http.post<ResolveDifferenceResult>('/api/tnet/purchase/arrival-difference/resolve', {
        diffId: payload.diffId.trim(),
        batchNo: payload.batchNo.trim(),
        resolution: payload.resolution,
        remark: payload.remark ?? '',
      });
    },
  };
}

/* ------------------------------ 视图层 ------------------------------ */

export interface PurchaseArrivalDifferenceWorkspaceProps {
  /** 注入 HTTP 客户端；默认使用 fetch 客户端接真 API。 */
  httpClient?: HttpClientLike;
  /** 初始批次号（可选）。 */
  initialBatchNo?: string;
}

const RESOLUTION_LABEL: Record<ResolveDifferencePayload['resolution'], string> = {
  ACCEPT: '接受差异',
  REJECT: '拒收',
  PARTIAL: '部分接受',
};

export function PurchaseArrivalDifferenceWorkspace(
  props: PurchaseArrivalDifferenceWorkspaceProps,
): React.ReactElement {
  const http = useMemo<HttpClientLike>(() => props.httpClient ?? createFetchHttpClient(), [props.httpClient]);
  const service = useMemo<ArrivalDifferenceService>(() => createArrivalDifferenceService(http), [http]);

  const [batchNo, setBatchNo] = useState<string>(props.initialBatchNo ?? '');
  const [rows, setRows] = useState<ArrivalDifferenceRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [submittingId, setSubmittingId] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    const check = validateBatchNo(batchNo);
    if (!check.ok) {
      setError(check.message ?? '参数非法');
      setRows([]);
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const items = await service.fetchDifferences(batchNo);
      setRows(items);
    } catch (e) {
      const err = e as Error;
      setError(err.message || '加载失败');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [batchNo, service]);

  useEffect(() => {
    if (props.initialBatchNo && props.initialBatchNo.trim().length > 0) {
      void load();
    }
    // 仅在挂载时按初始批次号加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResolve = useCallback(
    async (row: ArrivalDifferenceRow, resolution: ResolveDifferencePayload['resolution']): Promise<void> => {
      const payload: ResolveDifferencePayload = {
        diffId: row.diffId,
        batchNo: row.batchNo,
        resolution,
      };
      const check = validateResolvePayload(payload);
      if (!check.ok) {
        setError(check.message ?? '参数非法');
        return;
      }
      setSubmittingId(row.diffId);
      setError('');
      setNotice('');
      try {
        const result = await service.resolveDifference(payload);
        setRows((prev) =>
          prev.map((r) => (r.diffId === result.diffId ? { ...r, status: result.status } : r)),
        );
        setNotice(`差异 ${result.diffId} 已处理（${RESOLUTION_LABEL[resolution]}）`);
      } catch (e) {
        const err = e as Error;
        setError(err.message || '提交失败');
      } finally {
        setSubmittingId('');
      }
    },
    [service],
  );

  const pendingCount = rows.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="purchase-arrival-difference-workspace" data-testid="purchase-arrival-difference-workspace">
      <header className="purchase-arrival-difference-workspace__header">
        <h1>核对本批到货差异</h1>
        <p className="purchase-arrival-difference-workspace__subtitle">
          按批次核对采购订单到货数量差异，并提交处理结论。
        </p>
      </header>

      <section className="purchase-arrival-difference-workspace__toolbar">
        <label htmlFor="batch-no-input">批次号</label>
        <input
          id="batch-no-input"
          data-testid="batch-no-input"
          type="text"
          value={batchNo}
          placeholder="请输入批次号"
          onChange={(e) => setBatchNo(e.target.value)}
        />
        <button
          type="button"
          data-testid="load-button"
          disabled={loading}
          onClick={() => {
            void load();
          }}
        >
          {loading ? '加载中…' : '查询'}
        </button>
        <span data-testid="pending-count">待处理：{pendingCount}</span>
      </section>

      {error.length > 0 ? (
        <div className="purchase-arrival-difference-workspace__error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      {notice.length > 0 ? (
        <div className="purchase-arrival-difference-workspace__notice" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      <table className="purchase-arrival-difference-workspace__table">
        <thead>
          <tr>
            <th>采购单号</th>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>单位</th>
            <th>应收数量</th>
            <th>实收数量</th>
            <th>差异数量</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={9} data-testid="empty-row">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.diffId} data-testid={`row-${row.diffId}`}>
                <td>{row.purchaseOrderNo}</td>
                <td>{row.materialCode}</td>
                <td>{row.materialName}</td>
                <td>{row.unit}</td>
                <td>{row.expectedQty}</td>
                <td>{row.arrivedQty}</td>
                <td>{row.differenceQty}</td>
                <td>{row.status === 'RESOLVED' ? '已处理' : '待处理'}</td>
                <td>
                  {row.status === 'RESOLVED' ? (
                    <span>—</span>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-testid={`accept-${row.diffId}`}
                        disabled={submittingId === row.diffId}
                        onClick={() => {
                          void handleResolve(row, 'ACCEPT');
                        }}
                      >
                        接受
                      </button>
                      <button
                        type="button"
                        data-testid={`partial-${row.diffId}`}
                        disabled={submittingId === row.diffId}
                        onClick={() => {
                          void handleResolve(row, 'PARTIAL');
                        }}
                      >
                        部分接受
                      </button>
                      <button
                        type="button"
                        data-testid={`reject-${row.diffId}`}
                        disabled={submittingId === row.diffId}
                        onClick={() => {
                          void handleResolve(row, 'REJECT');
                        }}
                      >
                        拒收
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default PurchaseArrivalDifferenceWorkspace;
