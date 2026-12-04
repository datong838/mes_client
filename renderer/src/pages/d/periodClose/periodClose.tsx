import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-periodClose
 * 页面：期间结账与受控更正（模块 TNET / 域 page）
 *
 * 说明：
 * - 本文件同时承载 handler（入参校验 + 编排）、service（业务规则）、repo（数据访问）。
 * - 数据访问通过上游 T-D2-api-client 的类型化 HTTP 客户端接真 API（不 mock）。
 * - 所有对外部模块的引用均使用动态 import + 结构化类型，避免在编译期强耦合上游未落地的具体导出名。
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type PeriodStatus = 'OPEN' | 'CLOSED' | 'LOCKED';

export interface PeriodRecord {
  periodId: string;
  period: string; // 形如 2025-01
  status: PeriodStatus;
  closedAt: string | null;
  closedBy: string | null;
  version: number;
}

export interface CorrectionRecord {
  correctionId: string;
  periodId: string;
  voucherNo: string;
  amount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface ClosePeriodInput {
  periodId: string;
  operator: string;
  idempotencyKey: string;
}

export interface ReopenPeriodInput {
  periodId: string;
  operator: string;
  reason: string;
  idempotencyKey: string;
}

export interface SubmitCorrectionInput {
  periodId: string;
  voucherNo: string;
  amount: number;
  reason: string;
  operator: string;
  idempotencyKey: string;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'PERIOD_NOT_FOUND'
  | 'PERIOD_STATE_CONFLICT'
  | 'DUPLICATE_REQUEST'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;

  constructor(code: ApiErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/* ------------------------------------------------------------------ */
/* 上游客户端适配（T-D2-api-client）                                    */
/* ------------------------------------------------------------------ */

interface HttpClientLike {
  get<T>(path: string, init?: unknown): Promise<T>;
  post<T>(path: string, body?: unknown, init?: unknown): Promise<T>;
}

interface ApiClientModuleLike {
  createApiClient?: (options?: unknown) => HttpClientLike;
  apiClient?: HttpClientLike;
  default?: HttpClientLike | { createApiClient?: (options?: unknown) => HttpClientLike };
}

let cachedClient: HttpClientLike | null = null;

async function resolveHttpClient(): Promise<HttpClientLike> {
  if (cachedClient) return cachedClient;
  const mod = (await import('../../../../../shared/api-client/index.js')) as unknown as ApiClientModuleLike;
  if (typeof mod.createApiClient === 'function') {
    cachedClient = mod.createApiClient({ baseUrl: '/api' });
  } else if (mod.apiClient) {
    cachedClient = mod.apiClient;
  } else if (mod.default && typeof mod.default === 'object' && 'get' in mod.default) {
    cachedClient = mod.default as HttpClientLike;
  } else if (mod.default && typeof mod.default === 'object' && 'createApiClient' in mod.default) {
    const factory = (mod.default as { createApiClient: (o?: unknown) => HttpClientLike }).createApiClient;
    cachedClient = factory({ baseUrl: '/api' });
  } else {
    throw new ApiError('UNKNOWN_ERROR', 'api-client 模块未导出可用的 HTTP 客户端');
  }
  return cachedClient;
}

/* ------------------------------------------------------------------ */
/* 入参校验（handler 层）                                              */
/* ------------------------------------------------------------------ */

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const IDEMPOTENCY_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function validateClosePeriodInput(input: ClosePeriodInput): void {
  if (!input || typeof input !== 'object') {
    throw new ApiError('INVALID_ARGUMENT', '请求体不能为空');
  }
  if (typeof input.periodId !== 'string' || input.periodId.trim().length === 0) {
    throw new ApiError('INVALID_ARGUMENT', 'periodId 不能为空');
  }
  if (typeof input.operator !== 'string' || input.operator.trim().length === 0) {
    throw new ApiError('INVALID_ARGUMENT', 'operator 不能为空');
  }
  if (typeof input.idempotencyKey !== 'string' || !IDEMPOTENCY_RE.test(input.idempotencyKey)) {
    throw new ApiError('INVALID_ARGUMENT', 'idempotencyKey 非法（8-64 位字母数字/下划线/中划线）');
  }
}

export function validateReopenPeriodInput(input: ReopenPeriodInput): void {
  validateClosePeriodInput({ periodId: input.periodId, operator: input.operator, idempotencyKey: input.idempotencyKey });
  if (typeof input.reason !== 'string' || input.reason.trim().length < 4) {
    throw new ApiError('INVALID_ARGUMENT', 'reason 至少 4 个字符');
  }
}

export function validateSubmitCorrectionInput(input: SubmitCorrectionInput): void {
  validateClosePeriodInput({ periodId: input.periodId, operator: input.operator, idempotencyKey: input.idempotencyKey });
  if (typeof input.voucherNo !== 'string' || input.voucherNo.trim().length === 0) {
    throw new ApiError('INVALID_ARGUMENT', 'voucherNo 不能为空');
  }
  if (typeof input.amount !== 'number' || !Number.isFinite(input.amount) || input.amount === 0) {
    throw new ApiError('INVALID_ARGUMENT', 'amount 必须为非零有限数值');
  }
  if (typeof input.reason !== 'string' || input.reason.trim().length < 4) {
    throw new ApiError('INVALID_ARGUMENT', 'reason 至少 4 个字符');
  }
}

export function validatePeriodFormat(period: string): void {
  if (typeof period !== 'string' || !PERIOD_RE.test(period)) {
    throw new ApiError('INVALID_ARGUMENT', 'period 格式应为 YYYY-MM');
  }
}

/* ------------------------------------------------------------------ */
/* repo 层：数据访问（真 API）                                          */
/* ------------------------------------------------------------------ */

export const periodCloseRepo = {
  async listPeriods(): Promise<PeriodRecord[]> {
    const client = await resolveHttpClient();
    const res = await client.get<{ items: PeriodRecord[] }>('/tnet/periods');
    if (!res || !Array.isArray(res.items)) {
      throw new ApiError('UNKNOWN_ERROR', '期间列表响应格式非法');
    }
    return res.items;
  },

  async listCorrections(periodId: string): Promise<CorrectionRecord[]> {
    const client = await resolveHttpClient();
    const res = await client.get<{ items: CorrectionRecord[] }>(
      `/tnet/periods/${encodeURIComponent(periodId)}/corrections`,
    );
    if (!res || !Array.isArray(res.items)) {
      throw new ApiError('UNKNOWN_ERROR', '更正列表响应格式非法');
    }
    return res.items;
  },

  async closePeriod(input: ClosePeriodInput): Promise<PeriodRecord> {
    const client = await resolveHttpClient();
    return client.post<PeriodRecord>(
      `/tnet/periods/${encodeURIComponent(input.periodId)}/close`,
      { operator: input.operator },
      { headers: { 'Idempotency-Key': input.idempotencyKey } },
    );
  },

  async reopenPeriod(input: ReopenPeriodInput): Promise<PeriodRecord> {
    const client = await resolveHttpClient();
    return client.post<PeriodRecord>(
      `/tnet/periods/${encodeURIComponent(input.periodId)}/reopen`,
      { operator: input.operator, reason: input.reason },
      { headers: { 'Idempotency-Key': input.idempotencyKey } },
    );
  },

  async submitCorrection(input: SubmitCorrectionInput): Promise<CorrectionRecord> {
    const client = await resolveHttpClient();
    return client.post<CorrectionRecord>(
      `/tnet/periods/${encodeURIComponent(input.periodId)}/corrections`,
      {
        voucherNo: input.voucherNo,
        amount: input.amount,
        reason: input.reason,
        operator: input.operator,
      },
      { headers: { 'Idempotency-Key': input.idempotencyKey } },
    );
  },
};

/* ------------------------------------------------------------------ */
/* service 层：业务规则                                                */
/* ------------------------------------------------------------------ */

export const periodCloseService = {
  async loadOverview(): Promise<{ periods: PeriodRecord[] }> {
    const periods = await periodCloseRepo.listPeriods();
    return { periods: [...periods].sort((a, b) => (a.period < b.period ? 1 : -1)) };
  },

  async loadCorrections(periodId: string): Promise<CorrectionRecord[]> {
    if (!periodId) throw new ApiError('INVALID_ARGUMENT', 'periodId 不能为空');
    return periodCloseRepo.listCorrections(periodId);
  },

  async closePeriod(input: ClosePeriodInput): Promise<PeriodRecord> {
    validateClosePeriodInput(input);
    const periods = await periodCloseRepo.listPeriods();
    const target = periods.find((p) => p.periodId === input.periodId);
    if (!target) throw new ApiError('PERIOD_NOT_FOUND', `期间不存在: ${input.periodId}`);
    if (target.status !== 'OPEN') {
      throw new ApiError('PERIOD_STATE_CONFLICT', `期间状态为 ${target.status}，不可结账`);
    }
    return periodCloseRepo.closePeriod(input);
  },

  async reopenPeriod(input: ReopenPeriodInput): Promise<PeriodRecord> {
    validateReopenPeriodInput(input);
    const periods = await periodCloseRepo.listPeriods();
    const target = periods.find((p) => p.periodId === input.periodId);
    if (!target) throw new ApiError('PERIOD_NOT_FOUND', `期间不存在: ${input.periodId}`);
    if (target.status === 'LOCKED') {
      throw new ApiError('PERIOD_STATE_CONFLICT', '期间已锁定，不可反结账');
    }
    if (target.status === 'OPEN') {
      throw new ApiError('PERIOD_STATE_CONFLICT', '期间未结账，无需反结账');
    }
    return periodCloseRepo.reopenPeriod(input);
  },

  async submitCorrection(input: SubmitCorrectionInput): Promise<CorrectionRecord> {
    validateSubmitCorrectionInput(input);
    const periods = await periodCloseRepo.listPeriods();
    const target = periods.find((p) => p.periodId === input.periodId);
    if (!target) throw new ApiError('PERIOD_NOT_FOUND', `期间不存在: ${input.periodId}`);
    if (target.status === 'OPEN') {
      throw new ApiError('PERIOD_STATE_CONFLICT', '期间未结账，请直接修改凭证而非提交受控更正');
    }
    return periodCloseRepo.submitCorrection(input);
  },
};

/* ------------------------------------------------------------------ */
/* 工具                                                                */
/* ------------------------------------------------------------------ */

export function makeIdempotencyKey(seed?: string): string {
  const base = seed ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return base.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64).padEnd(8, '0');
}

function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err && typeof err === 'object') {
    const anyErr = err as { code?: unknown; message?: unknown; status?: unknown };
    if (typeof anyErr.code === 'string') {
      return new ApiError(anyErr.code as ApiErrorCode, String(anyErr.message ?? '请求失败'), Number(anyErr.status ?? 0));
    }
    if (typeof anyErr.message === 'string') {
      return new ApiError('NETWORK_ERROR', anyErr.message);
    }
  }
  return new ApiError('UNKNOWN_ERROR', '未知错误');
}

/* ------------------------------------------------------------------ */
/* 页面组件                                                            */
/* ------------------------------------------------------------------ */

export interface PeriodClosePageProps {
  operator?: string;
}

export function PeriodClosePage({ operator = 'system' }: PeriodClosePageProps): JSX.Element {
  const [periods, setPeriods] = useState<PeriodRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [corrections, setCorrections] = useState<CorrectionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const [reopenReason, setReopenReason] = useState<string>('');
  const [voucherNo, setVoucherNo] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [correctionReason, setCorrectionReason] = useState<string>('');

  const selected = useMemo(
    () => periods.find((p) => p.periodId === selectedId) ?? null,
    [periods, selectedId],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const overview = await periodCloseService.loadOverview();
      setPeriods(overview.periods);
      setSelectedId((prev) => {
        if (prev && overview.periods.some((p) => p.periodId === prev)) return prev;
        return overview.periods.length > 0 ? overview.periods[0].periodId : '';
      });
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!selectedId) {
      setCorrections([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const items = await periodCloseService.loadCorrections(selectedId);
        if (!cancelled) setCorrections(items);
      } catch (err) {
        if (!cancelled) setError(toApiError(err).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const handleClose = useCallback(async () => {
    if (!selected) return;
    setError('');
    setNotice('');
    try {
      await periodCloseService.closePeriod({
        periodId: selected.periodId,
        operator,
        idempotencyKey: makeIdempotencyKey(`close-${selected.periodId}-${selected.version}`),
      });
      setNotice(`期间 ${selected.period} 已结账`);
      await refresh();
    } catch (err) {
      setError(toApiError(err).message);
    }
  }, [selected, operator, refresh]);

  const handleReopen = useCallback(async () => {
    if (!selected) return;
    setError('');
    setNotice('');
    try {
      await periodCloseService.reopenPeriod({
        periodId: selected.periodId,
        operator,
        reason: reopenReason,
        idempotencyKey: makeIdempotencyKey(`reopen-${selected.periodId}-${selected.version}`),
      });
      setNotice(`期间 ${selected.period} 已反结账`);
      setReopenReason('');
      await refresh();
    } catch (err) {
      setError(toApiError(err).message);
    }
  }, [selected, operator, reopenReason, refresh]);

  const handleCorrection = useCallback(async () => {
    if (!selected) return;
    setError('');
    setNotice('');
    try {
      await periodCloseService.submitCorrection({
        periodId: selected.periodId,
        voucherNo,
        amount: Number(amount),
        reason: correctionReason,
        operator,
        idempotencyKey: makeIdempotencyKey(`corr-${selected.periodId}-${voucherNo}-${amount}`),
      });
      setNotice('受控更正已提交');
      setVoucherNo('');
      setAmount('');
      setCorrectionReason('');
      const items = await periodCloseService.loadCorrections(selected.periodId);
      setCorrections(items);
    } catch (err) {
      setError(toApiError(err).message);
    }
  }, [selected, voucherNo, amount, correctionReason, operator]);

  return (
    <div className="tnet-period-close-page" data-testid="period-close-page">
      <header className="tnet-page-header">
        <h1>期间结账与受控更正</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="tnet-alert tnet-alert-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="tnet-alert tnet-alert-info" role="status" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      <section className="tnet-period-list">
        <h2>会计期间</h2>
        {periods.length === 0 && !loading ? <p>暂无期间数据</p> : null}
        <ul>
          {periods.map((p) => (
            <li key={p.periodId}>
              <button
                type="button"
                className={p.periodId === selectedId ? 'active' : ''}
                onClick={() => setSelectedId(p.periodId)}
              >
                {p.period} · {p.status}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {selected ? (
        <section className="tnet-period-detail">
          <h2>期间详情：{selected.period}</h2>
          <dl>
            <dt>状态</dt>
            <dd data-testid="period-status">{statusLabel(selected.status)}</dd>
            <dt>结账时间</dt>
            <dd>{selected.closedAt ?? '-'}</dd>
            <dt>结账人</dt>
            <dd>{selected.closedBy ?? '-'}</dd>
          </dl>

          <div className="tnet-actions">
            <button
              type="button"
              onClick={() => void handleClose()}
              disabled={selected.status !== 'OPEN'}
            >
              结账
            </button>
            <input
              type="text"
              placeholder="反结账原因（至少 4 字）"
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
            />
            <button
              type="button"
              onClick={() => void handleReopen()}
              disabled={selected.status !== 'CLOSED'}
            >
              反结账
            </button>
          </div>

          <div className="tnet-correction-form">
            <h3>受控更正</h3>
            <input
              type="text"
              placeholder="凭证号"
              value={voucherNo}
              onChange={(e) => setVoucherNo(e.target.value)}
            />
            <input
              type="number"
              placeholder="金额（非零）"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <input
              type="text"
              placeholder="更正原因（至少 4 字）"
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
            />
            <button
              type="button"
              onClick={() => void handleCorrection()}
              disabled={selected.status === 'OPEN'}
            >
              提交更正
            </button>
          </div>

          <div className="tnet-correction-list">
            <h3>更正记录</h3>
            {corrections.length === 0 ? <p>暂无更正记录</p> : null}
            <table>
              <thead>
                <tr>
                  <th>凭证号</th>
                  <th>金额</th>
                  <th>原因</th>
                  <th>状态</th>
                  <th>提交时间</th>
                </tr>
              </thead>
              <tbody>
                {corrections.map((c) => (
                  <tr key={c.correctionId}>
                    <td>{c.voucherNo}</td>
                    <td>{c.amount}</td>
                    <td>{c.reason}</td>
                    <td>{statusLabel(c.status)}</td>
                    <td>{c.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default PeriodClosePage;
