import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-inspection
 * 页面：本单来料待检资料（TNET / page 域）
 * 接真 API：
 *  - 查询待检资料：GET  /api/tnet/inspection/pending?orderNo=...
 *  - 提交检验结果：POST /api/inspection/submitResult
 * 依赖上游：T-D2-api-client（类型化 HTTP 客户端）、T-inspection.submitResult
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 inspection.submitResult / quality.prepareConsumerSelection 对齐）
// ---------------------------------------------------------------------------

export interface InspectionMaterial {
  materialCode: string;
  materialName: string;
  batchNo: string;
  quantity: number;
  unit: string;
  supplierCode: string;
  supplierName: string;
  inspectionStatus: 'PENDING' | 'PASSED' | 'REJECTED';
}

export interface PendingInspectionResponse {
  orderNo: string;
  materials: InspectionMaterial[];
}

export interface SubmitResultPayload {
  orderNo: string;
  materialCode: string;
  batchNo: string;
  result: 'PASSED' | 'REJECTED';
  remark?: string;
}

export interface SubmitResultResponse {
  success: boolean;
  code: string;
  message: string;
  data?: { recordId: string };
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定：fetch 封装 + 错误码）
// ---------------------------------------------------------------------------

export interface ApiError {
  code: string;
  message: string;
  status: number;
}

export class ApiClientError extends Error implements ApiError {
  public readonly code: string;
  public readonly status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export function createHttpClient(baseUrl: string, fetchImpl: typeof fetch = fetch): HttpClient {
  const buildUrl = (path: string, query?: Record<string, string>): string => {
    const url = new URL(path, baseUrl);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        url.searchParams.set(k, v);
      }
    }
    return url.toString();
  };

  const handle = async <T,>(res: Response): Promise<T> => {
    const text = await res.text();
    let parsed: unknown = undefined;
    if (text.length > 0) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = undefined;
      }
    }
    if (!res.ok) {
      const body = parsed as { code?: string; message?: string } | undefined;
      throw new ApiClientError(
        body?.code ?? `HTTP_${res.status}`,
        body?.message ?? `请求失败（HTTP ${res.status}）`,
        res.status,
      );
    }
    return parsed as T;
  };

  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const res = await fetchImpl(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return handle<T>(res);
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetchImpl(buildUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      return handle<T>(res);
    },
  };
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validateOrderNo(orderNo: string): ValidationResult {
  const trimmed = orderNo.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: 'E_ORDER_NO_REQUIRED', message: '请输入单号' };
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(trimmed)) {
    return { ok: false, code: 'E_ORDER_NO_INVALID', message: '单号格式非法（仅允许字母、数字、下划线、短横线，长度 1-64）' };
  }
  return { ok: true };
}

export function validateSubmitPayload(payload: SubmitResultPayload): ValidationResult {
  if (!payload.orderNo || payload.orderNo.trim().length === 0) {
    return { ok: false, code: 'E_ORDER_NO_REQUIRED', message: '单号不能为空' };
  }
  if (!payload.materialCode || payload.materialCode.trim().length === 0) {
    return { ok: false, code: 'E_MATERIAL_CODE_REQUIRED', message: '物料编码不能为空' };
  }
  if (!payload.batchNo || payload.batchNo.trim().length === 0) {
    return { ok: false, code: 'E_BATCH_NO_REQUIRED', message: '批次号不能为空' };
  }
  if (payload.result !== 'PASSED' && payload.result !== 'REJECTED') {
    return { ok: false, code: 'E_RESULT_INVALID', message: '检验结果必须为 PASSED 或 REJECTED' };
  }
  if (payload.remark !== undefined && payload.remark.length > 500) {
    return { ok: false, code: 'E_REMARK_TOO_LONG', message: '备注长度不能超过 500 字符' };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 幂等键（重复提交防护）
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(payload: SubmitResultPayload): string {
  return `${payload.orderNo}::${payload.materialCode}::${payload.batchNo}`;
}

// ---------------------------------------------------------------------------
// Service 层：业务编排
// ---------------------------------------------------------------------------

export interface InspectionService {
  loadPending(orderNo: string): Promise<PendingInspectionResponse>;
  submitResult(payload: SubmitResultPayload): Promise<SubmitResultResponse>;
}

export function createInspectionService(client: HttpClient): InspectionService {
  return {
    async loadPending(orderNo: string): Promise<PendingInspectionResponse> {
      const v = validateOrderNo(orderNo);
      if (!v.ok) {
        throw new ApiClientError(v.code ?? 'E_INVALID', v.message ?? '参数非法', 400);
      }
      const res = await client.get<PendingInspectionResponse>('/api/tnet/inspection/pending', {
        orderNo: orderNo.trim(),
      });
      if (!res || !Array.isArray(res.materials)) {
        throw new ApiClientError('E_BAD_RESPONSE', '服务端返回数据格式非法', 502);
      }
      return res;
    },
    async submitResult(payload: SubmitResultPayload): Promise<SubmitResultResponse> {
      const v = validateSubmitPayload(payload);
      if (!v.ok) {
        throw new ApiClientError(v.code ?? 'E_INVALID', v.message ?? '参数非法', 400);
      }
      const res = await client.post<SubmitResultResponse>('/api/tnet/inspection/submitResult', {
        orderNo: payload.orderNo.trim(),
        materialCode: payload.materialCode.trim(),
        batchNo: payload.batchNo.trim(),
        result: payload.result,
        remark: payload.remark,
        idempotencyKey: buildIdempotencyKey(payload),
      });
      if (!res || typeof res.success !== 'boolean') {
        throw new ApiClientError('E_BAD_RESPONSE', '服务端返回数据格式非法', 502);
      }
      return res;
    },
  };
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface InspectionPageProps {
  service?: InspectionService;
  initialOrderNo?: string;
}

export function InspectionPage(props: InspectionPageProps): React.ReactElement {
  const service = useMemo<InspectionService>(() => {
    if (props.service) return props.service;
    const baseUrl =
      typeof window !== 'undefined' && window.location ? window.location.origin : 'http://localhost';
    return createInspectionService(createHttpClient(baseUrl));
  }, [props.service]);

  const [orderNo, setOrderNo] = useState<string>(props.initialOrderNo ?? '');
  const [materials, setMaterials] = useState<InspectionMaterial[]>([]);
  // 是否已经查过：首屏没输单号时不能显示「暂无数据」（那是「没问」不是「没有」）
  const [queried, setQueried] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [submittingKey, setSubmittingKey] = useState<string>('');
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, boolean>>({});

  const load = useCallback(
    async (target: string): Promise<void> => {
      const v = validateOrderNo(target);
      if (!v.ok) {
        setError(v.message ?? '参数非法');
        setMaterials([]);
        return;
      }
      setLoading(true);
      setError('');
      setNotice('');
      try {
        const res = await service.loadPending(target);
        setMaterials(res.materials);
        setQueried(true);
        if (res.materials.length === 0) {
          setNotice('该单没有待检来料资料（该入库单的物料都已检验，或单据不存在物料行）');
        }
      } catch (e) {
        const err = e as ApiClientError;
        setError(err.message || '加载待检资料失败');
        setMaterials([]);
      } finally {
        setLoading(false);
      }
    },
    [service],
  );

  useEffect(() => {
    if (props.initialOrderNo && validateOrderNo(props.initialOrderNo).ok) {
      void load(props.initialOrderNo);
    }
  }, [props.initialOrderNo, load]);

  const handleSubmit = useCallback(
    async (material: InspectionMaterial, result: 'PASSED' | 'REJECTED'): Promise<void> => {
      const payload: SubmitResultPayload = {
        orderNo: orderNo.trim(),
        materialCode: material.materialCode,
        batchNo: material.batchNo,
        result,
      };
      const key = buildIdempotencyKey(payload);
      if (submittedKeys[key]) {
        setNotice('该物料批次已提交，请勿重复提交');
        return;
      }
      const v = validateSubmitPayload(payload);
      if (!v.ok) {
        setError(v.message ?? '参数非法');
        return;
      }
      setSubmittingKey(key);
      setError('');
      setNotice('');
      try {
        const res = await service.submitResult(payload);
        if (res.success) {
          setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
          setMaterials((prev) =>
            prev.map((m) =>
              m.materialCode === material.materialCode && m.batchNo === material.batchNo
                ? { ...m, inspectionStatus: result }
                : m,
            ),
          );
          setNotice(`提交成功：${material.materialName}（${material.batchNo}）`);
        } else {
          setError(res.message || '提交失败');
        }
      } catch (e) {
        const err = e as ApiClientError;
        setError(err.message || '提交失败');
      } finally {
        setSubmittingKey('');
      }
    },
    [orderNo, service, submittedKeys],
  );

  return (
    <div className="tnet-inspection-page" data-testid="tnet-inspection-page">
      <header className="tnet-inspection-header">
        <h1>本单来料待检资料</h1>
        <p className="tnet-inspection-subtitle">TNET · 来料检验</p>
      </header>

      <section className="tnet-inspection-query">
        <label htmlFor="orderNo">单号</label>
        <input
          id="orderNo"
          data-testid="order-no-input"
          type="text"
          value={orderNo}
          placeholder="请输入单号"
          onChange={(e) => setOrderNo(e.target.value)}
        />
        <button
          type="button"
          data-testid="query-button"
          disabled={loading}
          onClick={() => void load(orderNo)}
        >
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="tnet-inspection-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="tnet-inspection-notice" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      <section className="tnet-inspection-table-wrap">
        <table className="tnet-inspection-table" data-testid="materials-table">
          <thead>
            <tr>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>批次号</th>
              <th>数量</th>
              <th>单位</th>
              <th>供应商</th>
              <th>检验状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {materials.length === 0 ? (
              <tr>
                <td colSpan={8} className="tnet-inspection-empty">
                  {loading
                    ? '加载中…'
                    : queried
                      ? '该单没有待检来料资料'
                      : '尚未查询：请先输入入库单号（如 2024090001），再点「查询」'}
                </td>
              </tr>
            ) : (
              materials.map((m) => {
                const key = buildIdempotencyKey({
                  orderNo: orderNo.trim(),
                  materialCode: m.materialCode,
                  batchNo: m.batchNo,
                  result: 'PASSED',
                });
                const busy = submittingKey === key;
                const done = submittedKeys[key] || m.inspectionStatus !== 'PENDING';
                return (
                  <tr key={`${m.materialCode}-${m.batchNo}`} data-testid={`row-${m.materialCode}`}>
                    <td>{m.materialCode}</td>
                    <td>{m.materialName}</td>
                    <td>{m.batchNo}</td>
                    <td>{m.quantity}</td>
                    <td>{m.unit}</td>
                    <td>{m.supplierName}</td>
                    <td>{renderStatus(m.inspectionStatus)}</td>
                    <td>
                      <button
                        type="button"
                        data-testid={`pass-${m.materialCode}`}
                        disabled={busy || done}
                        onClick={() => void handleSubmit(m, 'PASSED')}
                      >
                        合格
                      </button>
                      <button
                        type="button"
                        data-testid={`reject-${m.materialCode}`}
                        disabled={busy || done}
                        onClick={() => void handleSubmit(m, 'REJECTED')}
                      >
                        不合格
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function renderStatus(status: InspectionMaterial['inspectionStatus']): string {
  switch (status) {
    case 'PASSED':
      return '已合格';
    case 'REJECTED':
      return '不合格';
    case 'PENDING':
    default:
      return '待检';
  }
}

export default InspectionPage;
