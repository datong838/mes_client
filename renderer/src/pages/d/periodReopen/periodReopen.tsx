import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-periodReopen
 * API: D.page.periodReopen (module TNET, domain page)
 *
 * 期间重开与历史记录 页面。
 * 分层：handler（入参校验 + 编排） / service（业务规则） / repo（数据访问，走真 HTTP 客户端）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PeriodReopenRecord {
  id: string;
  periodCode: string;
  periodName: string;
  reopenedBy: string;
  reopenedAt: string;
  reason: string;
  status: 'REOPENED' | 'CLOSED';
}

export interface ReopenPeriodInput {
  periodCode: string;
  reason: string;
  operator: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_INPUT: 'E_INVALID_INPUT',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  PERIOD_NOT_FOUND: 'E_PERIOD_NOT_FOUND',
  PERIOD_ALREADY_OPEN: 'E_PERIOD_ALREADY_OPEN',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/page/periodReopen';

/** 默认 HTTP 客户端：基于 fetch，接真 API。 */
export const defaultHttpClient: HttpClient = {
  async get<T>(path: string): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  },
  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  },
};

// ---------------------------------------------------------------------------
// repo 层：数据访问
// ---------------------------------------------------------------------------

export interface PeriodReopenRepo {
  listHistory(): Promise<PeriodReopenRecord[]>;
  reopenPeriod(input: ReopenPeriodInput): Promise<PeriodReopenRecord>;
}

export function createPeriodReopenRepo(http: HttpClient): PeriodReopenRepo {
  return {
    async listHistory(): Promise<PeriodReopenRecord[]> {
      const data = await http.get<{ items: PeriodReopenRecord[] }>('/history');
      return Array.isArray(data.items) ? data.items : [];
    },
    async reopenPeriod(input: ReopenPeriodInput): Promise<PeriodReopenRecord> {
      return http.post<PeriodReopenRecord>('/reopen', input);
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

export interface PeriodReopenService {
  loadHistory(): Promise<Result<PeriodReopenRecord[]>>;
  reopen(input: ReopenPeriodInput): Promise<Result<PeriodReopenRecord>>;
}

export function createPeriodReopenService(repo: PeriodReopenRepo): PeriodReopenService {
  return {
    async loadHistory(): Promise<Result<PeriodReopenRecord[]>> {
      try {
        const items = await repo.listHistory();
        return { ok: true, data: items };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
    async reopen(input: ReopenPeriodInput): Promise<Result<PeriodReopenRecord>> {
      try {
        const record = await repo.reopenPeriod(input);
        return { ok: true, data: record };
      } catch (err) {
        return { ok: false, error: toApiError(err) };
      }
    },
  };
}

function toApiError(err: unknown): ApiError {
  if (err && typeof err === 'object' && 'code' in err && 'message' in err) {
    const e = err as { code: unknown; message: unknown };
    return { code: String(e.code), message: String(e.message) };
  }
  if (err instanceof Error) {
    return { code: ErrorCodes.NETWORK, message: err.message };
  }
  return { code: ErrorCodes.SERVER, message: '未知错误' };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export interface ReopenFormInput {
  periodCode: string;
  reason: string;
  operator: string;
}

export function validateReopenInput(input: ReopenFormInput): Result<ReopenPeriodInput> {
  const periodCode = (input.periodCode ?? '').trim();
  const reason = (input.reason ?? '').trim();
  const operator = (input.operator ?? '').trim();

  if (!periodCode) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: '期间编码不能为空' } };
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodCode)) {
    return {
      ok: false,
      error: { code: ErrorCodes.INVALID_INPUT, message: '期间编码格式应为 YYYY-MM' },
    };
  }
  if (!reason) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: '重开原因不能为空' } };
  }
  if (reason.length > 200) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: '重开原因不能超过 200 字' } };
  }
  if (!operator) {
    return { ok: false, error: { code: ErrorCodes.INVALID_INPUT, message: '操作人不能为空' } };
  }
  return { ok: true, data: { periodCode, reason, operator } };
}

export interface PeriodReopenHandler {
  submit(input: ReopenFormInput): Promise<Result<PeriodReopenRecord>>;
  history(): Promise<Result<PeriodReopenRecord[]>>;
}

export function createPeriodReopenHandler(service: PeriodReopenService): PeriodReopenHandler {
  const inFlight = new Set<string>();
  return {
    async submit(input: ReopenFormInput): Promise<Result<PeriodReopenRecord>> {
      const validated = validateReopenInput(input);
      if (!validated.ok) {
        return validated;
      }
      const key = `${validated.data.periodCode}::${validated.data.operator}`;
      if (inFlight.has(key)) {
        return {
          ok: false,
          error: { code: ErrorCodes.DUPLICATE_SUBMIT, message: '该期间正在提交重开，请勿重复操作' },
        };
      }
      inFlight.add(key);
      try {
        return await service.reopen(validated.data);
      } finally {
        inFlight.delete(key);
      }
    },
    async history(): Promise<Result<PeriodReopenRecord[]>> {
      return service.loadHistory();
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface PeriodReopenPageProps {
  handler?: PeriodReopenHandler;
}

export function createDefaultHandler(): PeriodReopenHandler {
  const repo = createPeriodReopenRepo(defaultHttpClient);
  const service = createPeriodReopenService(repo);
  return createPeriodReopenHandler(service);
}

export function PeriodReopenPage({ handler }: PeriodReopenPageProps): JSX.Element {
  const activeHandler = useMemo<PeriodReopenHandler>(() => handler ?? createDefaultHandler(), [handler]);

  const [periodCode, setPeriodCode] = useState('');
  const [reason, setReason] = useState('');
  const [operator, setOperator] = useState('');
  const [records, setRecords] = useState<PeriodReopenRecord[]>([]);
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true);
    const res = await activeHandler.history();
    setLoading(false);
    if (res.ok) {
      setRecords(res.data);
    } else {
      setError(`${res.error.code}: ${res.error.message}`);
    }
  }, [activeHandler]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      setMessage('');
      setError('');
      const res = await activeHandler.submit({ periodCode, reason, operator });
      if (res.ok) {
        setMessage(`期间 ${res.data.periodCode} 已重开`);
        setReason('');
        await refresh();
      } else {
        setError(`${res.error.code}: ${res.error.message}`);
      }
    },
    [activeHandler, periodCode, reason, operator, refresh],
  );

  return (
    <div className="period-reopen-page" data-testid="period-reopen-page">
      <header className="period-reopen-page__header">
        <h1>期间重开与历史记录</h1>
      </header>

      <section className="period-reopen-page__form">
        <form onSubmit={(e) => void onSubmit(e)}>
          <div className="field">
            <label htmlFor="periodCode">期间编码</label>
            <input
              id="periodCode"
              name="periodCode"
              placeholder="YYYY-MM"
              value={periodCode}
              onChange={(e) => setPeriodCode(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="reason">重开原因</label>
            <textarea
              id="reason"
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="operator">操作人</label>
            <input
              id="operator"
              name="operator"
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
            />
          </div>
          <button type="submit" disabled={loading}>
            提交重开
          </button>
        </form>
        {message ? <p className="msg-success">{message}</p> : null}
        {error ? <p className="msg-error">{error}</p> : null}
      </section>

      <section className="period-reopen-page__history">
        <h2>历史记录</h2>
        {loading ? <p>加载中…</p> : null}
        <table>
          <thead>
            <tr>
              <th>期间编码</th>
              <th>期间名称</th>
              <th>操作人</th>
              <th>重开时间</th>
              <th>原因</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={6}>暂无记录</td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id}>
                  <td>{r.periodCode}</td>
                  <td>{r.periodName}</td>
                  <td>{r.reopenedBy}</td>
                  <td>{r.reopenedAt}</td>
                  <td>{r.reason}</td>
                  <td>{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default PeriodReopenPage;
