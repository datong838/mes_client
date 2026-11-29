import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-customerCredit
 * 客户信用审核页面（模块 TNET，域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateXxx / submitReview）
 *  - service: 业务规则（额度、状态流转）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type CreditStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CustomerCreditRecord {
  id: string;
  customerId: string;
  customerName: string;
  applyAmount: number;
  approvedAmount: number | null;
  status: CreditStatus;
  remark: string;
  updatedAt: string;
}

export interface ReviewInput {
  id: string;
  decision: 'APPROVE' | 'REJECT';
  approvedAmount?: number;
  remark?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_ID: 'E_INVALID_ID',
  INVALID_DECISION: 'E_INVALID_DECISION',
  INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  AMOUNT_EXCEED: 'E_AMOUNT_EXCEED',
  ALREADY_REVIEWED: 'E_ALREADY_REVIEWED',
  NETWORK: 'E_NETWORK',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export function validateReviewInput(input: ReviewInput): ApiError | null {
  if (!input || typeof input.id !== 'string' || input.id.trim() === '') {
    return { code: ErrorCodes.INVALID_ID, message: '审核记录 ID 不能为空' };
  }
  if (input.decision !== 'APPROVE' && input.decision !== 'REJECT') {
    return { code: ErrorCodes.INVALID_DECISION, message: '审核结论非法' };
  }
  if (input.decision === 'APPROVE') {
    const amount = input.approvedAmount;
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      return { code: ErrorCodes.INVALID_AMOUNT, message: '批准额度必须为正数' };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function checkBusinessRules(
  record: CustomerCreditRecord,
  input: ReviewInput,
): ApiError | null {
  if (record.status !== 'PENDING') {
    return { code: ErrorCodes.ALREADY_REVIEWED, message: '该记录已审核，不能重复提交' };
  }
  if (
    input.decision === 'APPROVE' &&
    typeof input.approvedAmount === 'number' &&
    input.approvedAmount > record.applyAmount
  ) {
    return { code: ErrorCodes.AMOUNT_EXCEED, message: '批准额度不能超过申请额度' };
  }
  return null;
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export const API_BASE = '/api/tnet/customer-credit';

export interface CreditRepo {
  list(): Promise<CustomerCreditRecord[]>;
  review(input: ReviewInput): Promise<CustomerCreditRecord>;
}

export function createCreditRepo(http: HttpClient): CreditRepo {
  return {
    async list(): Promise<CustomerCreditRecord[]> {
      const res = await http.get<{ items: CustomerCreditRecord[] }>(`${API_BASE}/list`);
      return Array.isArray(res.items) ? res.items : [];
    },
    async review(input: ReviewInput): Promise<CustomerCreditRecord> {
      return http.post<CustomerCreditRecord>(`${API_BASE}/review`, input);
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 编排（校验 -> 业务 -> 落库）
// ---------------------------------------------------------------------------

export async function submitReview(
  repo: CreditRepo,
  record: CustomerCreditRecord,
  input: ReviewInput,
): Promise<ApiResult<CustomerCreditRecord>> {
  const invalid = validateReviewInput(input);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const ruleErr = checkBusinessRules(record, input);
  if (ruleErr) {
    return { ok: false, error: ruleErr };
  }
  try {
    const updated = await repo.review(input);
    return { ok: true, data: updated };
  } catch (e) {
    const message = e instanceof Error ? e.message : '网络请求失败';
    return { ok: false, error: { code: ErrorCodes.NETWORK, message } };
  }
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端（基于 fetch，接真 API）
// ---------------------------------------------------------------------------

export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const doFetch = async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const resp = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    return (await resp.json()) as T;
  };
  return {
    get: <T,>(path: string) => doFetch<T>(path, { method: 'GET' }),
    post: <T,>(path: string, body: unknown) =>
      doFetch<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  };
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface CustomerCreditPageProps {
  http?: HttpClient;
}

export function CustomerCreditPage(props: CustomerCreditPageProps): JSX.Element {
  const http = useMemo<HttpClient>(() => props.http ?? createFetchHttpClient(), [props.http]);
  const repo = useMemo<CreditRepo>(() => createCreditRepo(http), [http]);

  const [records, setRecords] = useState<CustomerCreditRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [selected, setSelected] = useState<CustomerCreditRecord | null>(null);
  const [amount, setAmount] = useState<string>('');
  const [remark, setRemark] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const items = await repo.list();
      setRecords(items);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSelect = (record: CustomerCreditRecord): void => {
    setSelected(record);
    setAmount(record.applyAmount.toString());
    setRemark('');
    setError('');
  };

  const onReview = async (decision: 'APPROVE' | 'REJECT'): Promise<void> => {
    if (!selected) {
      setError('请先选择一条待审核记录');
      return;
    }
    const input: ReviewInput = {
      id: selected.id,
      decision,
      remark,
      ...(decision === 'APPROVE' ? { approvedAmount: Number(amount) } : {}),
    };
    const result = await submitReview(repo, selected, input);
    if (!result.ok) {
      setError(`${result.error.code}: ${result.error.message}`);
      return;
    }
    setSelected(null);
    await load();
  };

  return (
    <div className="page-customer-credit" data-testid="page-customer-credit">
      <header className="page-header">
        <h1>客户信用审核</h1>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="page-error" role="alert" data-testid="credit-error">
          {error}
        </div>
      ) : null}

      <table className="credit-table">
        <thead>
          <tr>
            <th>客户</th>
            <th>申请额度</th>
            <th>批准额度</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {records.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="credit-empty">
                暂无待审核记录
              </td>
            </tr>
          ) : (
            records.map((r) => (
              <tr key={r.id} data-testid={`credit-row-${r.id}`}>
                <td>{r.customerName}</td>
                <td>{r.applyAmount}</td>
                <td>{r.approvedAmount ?? '-'}</td>
                <td>{r.status}</td>
                <td>{r.updatedAt}</td>
                <td>
                  <button
                    type="button"
                    disabled={r.status !== 'PENDING'}
                    onClick={() => onSelect(r)}
                  >
                    审核
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {selected ? (
        <section className="credit-review-panel" data-testid="credit-review-panel">
          <h2>审核：{selected.customerName}</h2>
          <label>
            批准额度
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              data-testid="credit-amount-input"
            />
          </label>
          <label>
            备注
            <input
              type="text"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              data-testid="credit-remark-input"
            />
          </label>
          <div className="credit-actions">
            <button type="button" onClick={() => void onReview('APPROVE')}>
              通过
            </button>
            <button type="button" onClick={() => void onReview('REJECT')}>
              拒绝
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default CustomerCreditPage;
