import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-dispatchCommitments
 * 页面：派工与资源承诺（模块 TNET / 域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateCommitmentInput / submitCommitment）
 *  - service: 业务规则（buildCommitmentPayload / 幂等键生成）
 *  - repo:    数据访问（通过 T-D2-api-client 类型化 HTTP 客户端接真 API）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type CommitmentStatus = 'pending' | 'committed' | 'released';

export interface DispatchCommitment {
  id: string;
  dispatchNo: string;
  resourceId: string;
  resourceName: string;
  quantity: number;
  unit: string;
  status: CommitmentStatus;
  committedAt: string;
  remark?: string;
}

export interface CommitmentInput {
  dispatchNo: string;
  resourceId: string;
  quantity: number;
  unit: string;
  remark?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** T-D2-api-client 暴露的类型化 HTTP 客户端最小接口（接真 API，不 mock）。 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_DISPATCH_NO: 'E_INVALID_DISPATCH_NO',
  INVALID_RESOURCE_ID: 'E_INVALID_RESOURCE_ID',
  INVALID_QUANTITY: 'E_INVALID_QUANTITY',
  INVALID_UNIT: 'E_INVALID_UNIT',
  DUPLICATE_COMMITMENT: 'E_DUPLICATE_COMMITMENT',
  NETWORK_ERROR: 'E_NETWORK_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export function validateCommitmentInput(input: CommitmentInput): ApiResult<CommitmentInput> {
  if (typeof input.dispatchNo !== 'string' || input.dispatchNo.trim().length === 0) {
    return { ok: false, error: { code: ErrorCodes.INVALID_DISPATCH_NO, message: '派工单号不能为空' } };
  }
  if (typeof input.resourceId !== 'string' || input.resourceId.trim().length === 0) {
    return { ok: false, error: { code: ErrorCodes.INVALID_RESOURCE_ID, message: '资源 ID 不能为空' } };
  }
  if (typeof input.quantity !== 'number' || !Number.isFinite(input.quantity) || input.quantity <= 0) {
    return { ok: false, error: { code: ErrorCodes.INVALID_QUANTITY, message: '承诺数量必须为正数' } };
  }
  if (typeof input.unit !== 'string' || input.unit.trim().length === 0) {
    return { ok: false, error: { code: ErrorCodes.INVALID_UNIT, message: '单位不能为空' } };
  }
  return {
    ok: true,
    data: {
      dispatchNo: input.dispatchNo.trim(),
      resourceId: input.resourceId.trim(),
      quantity: input.quantity,
      unit: input.unit.trim(),
      remark: input.remark?.trim() || undefined,
    },
  };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

/** 幂等键：同一派工单 + 资源 + 数量 + 单位 视为同一承诺。 */
export function buildIdempotencyKey(input: CommitmentInput): string {
  return [input.dispatchNo, input.resourceId, String(input.quantity), input.unit].join('::');
}

export function buildCommitmentPayload(input: CommitmentInput): Record<string, unknown> {
  return {
    dispatchNo: input.dispatchNo,
    resourceId: input.resourceId,
    quantity: input.quantity,
    unit: input.unit,
    remark: input.remark ?? null,
  };
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export const API_BASE = '/api/tnet/dispatch-commitments';

export async function fetchCommitments(client: TypedHttpClient): Promise<ApiResult<DispatchCommitment[]>> {
  try {
    // 服务端返回 { items, total, note }；老写法按裸数组取，items 变成 undefined 后调用方 .reduce 直接崩
    const body = await client.get<DispatchCommitment[] | { items?: DispatchCommitment[] }>(API_BASE);
    const data = Array.isArray(body) ? body : (body?.items ?? []);
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: { code: ErrorCodes.NETWORK_ERROR, message: toMessage(err) } };
  }
}

export async function postCommitment(
  client: TypedHttpClient,
  input: CommitmentInput,
): Promise<ApiResult<DispatchCommitment>> {
  try {
    const data = await client.post<DispatchCommitment>(API_BASE, buildCommitmentPayload(input), {
      'Idempotency-Key': buildIdempotencyKey(input),
    });
    return { ok: true, data };
  } catch (err) {
    const message = toMessage(err);
    if (/duplicate|conflict|409/i.test(message)) {
      return { ok: false, error: { code: ErrorCodes.DUPLICATE_COMMITMENT, message: '该承诺已存在（重复提交）' } };
    }
    return { ok: false, error: { code: ErrorCodes.NETWORK_ERROR, message } };
  }
}

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return '未知错误';
}

// ---------------------------------------------------------------------------
// handler: 编排（校验 -> 提交）
// ---------------------------------------------------------------------------

export async function submitCommitment(
  client: TypedHttpClient,
  raw: CommitmentInput,
): Promise<ApiResult<DispatchCommitment>> {
  const validated = validateCommitmentInput(raw);
  if (!validated.ok) return validated;
  return postCommitment(client, validated.data);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface DispatchCommitmentsPageProps {
  client: TypedHttpClient;
}

const STATUS_LABEL: Record<CommitmentStatus, string> = {
  pending: '待承诺',
  committed: '已承诺',
  released: '已释放',
};

export function DispatchCommitmentsPage({ client }: DispatchCommitmentsPageProps): JSX.Element {
  const [items, setItems] = useState<DispatchCommitment[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<CommitmentInput>({
    dispatchNo: '',
    resourceId: '',
    quantity: 1,
    unit: '件',
    remark: '',
  });

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    const res = await fetchCommitments(client);
    if (res.ok) {
      setItems(res.data);
    } else {
      setError(`${res.error.code}: ${res.error.message}`);
    }
    setLoading(false);
  }, [client]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      setError(null);
      const res = await submitCommitment(client, form);
      if (res.ok) {
        setForm({ dispatchNo: '', resourceId: '', quantity: 1, unit: '件', remark: '' });
        await reload();
      } else {
        setError(`${res.error.code}: ${res.error.message}`);
      }
    },
    [client, form, reload],
  );

  // 累加浮点数会掉出 79835060.97000001 这种尾数，合计按 2 位小数收口
  const totalQuantity = useMemo(
    () => Math.round(items.reduce((sum, it) => sum + (Number.isFinite(it.quantity) ? it.quantity : 0), 0) * 100) / 100,
    [items],
  );

  return (
    <div className="page-dispatch-commitments" data-testid="page-dispatch-commitments">
      <header className="page-header">
        <h1>派工与资源承诺</h1>
        <span className="page-subtitle">TNET / 派工资源承诺管理</span>
      </header>

      <form className="commitment-form" onSubmit={onSubmit} data-testid="commitment-form">
        <label>
          派工单号
          <input
            name="dispatchNo"
            value={form.dispatchNo}
            onChange={(e) => setForm({ ...form, dispatchNo: e.target.value })}
            placeholder="如 DSP-2024-0001"
          />
        </label>
        <label>
          资源 ID
          <input
            name="resourceId"
            value={form.resourceId}
            onChange={(e) => setForm({ ...form, resourceId: e.target.value })}
            placeholder="如 RES-001"
          />
        </label>
        <label>
          数量
          <input
            name="quantity"
            type="number"
            min={0}
            step={1}
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
          />
        </label>
        <label>
          单位
          <input
            name="unit"
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
          />
        </label>
        <label>
          备注
          <input
            name="remark"
            value={form.remark ?? ''}
            onChange={(e) => setForm({ ...form, remark: e.target.value })}
          />
        </label>
        <button type="submit">提交承诺</button>
      </form>

      {error !== null && (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      )}

      <section className="commitment-summary">
        <span>共 {items.length} 条承诺</span>
        <span>合计数量 {totalQuantity}</span>
        <button type="button" onClick={() => void reload()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      <table className="commitment-table" data-testid="commitment-table">
        <thead>
          <tr>
            <th>派工单号</th>
            <th>资源</th>
            <th>数量</th>
            <th>单位</th>
            <th>状态</th>
            <th>承诺时间</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7}>暂无承诺记录</td>
            </tr>
          ) : (
            items.map((it) => (
              <tr key={it.id}>
                <td>{it.dispatchNo}</td>
                <td>{it.resourceName || it.resourceId}</td>
                <td>{it.quantity}</td>
                <td>{it.unit}</td>
                <td>{STATUS_LABEL[it.status] ?? it.status}</td>
                <td>{it.committedAt}</td>
                <td>{it.remark ?? ''}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default DispatchCommitmentsPage;
