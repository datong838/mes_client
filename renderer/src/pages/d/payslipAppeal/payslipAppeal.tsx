import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.payslipAppeal —— 查看本人工资条 / 工资条申诉页面
 *
 * 分层约定（同文件内实现）：
 *  - handler: 入参校验 + 编排 + 错误码
 *  - service: 业务规则（申诉原因校验、状态流转）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PayslipItem {
  code: string;
  name: string;
  amount: number;
}

export interface Payslip {
  id: string;
  period: string; // YYYY-MM
  employeeId: string;
  employeeName: string;
  grossAmount: number;
  netAmount: number;
  items: PayslipItem[];
  issuedAt: string;
}

export type AppealStatus = 'pending' | 'accepted' | 'rejected';

export interface PayslipAppeal {
  id: string;
  payslipId: string;
  reason: string;
  status: AppealStatus;
  createdAt: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_PERIOD: 'E_INVALID_PERIOD',
  INVALID_PAYSLIP_ID: 'E_INVALID_PAYSLIP_ID',
  INVALID_REASON: 'E_INVALID_REASON',
  DUPLICATE_APPEAL: 'E_DUPLICATE_APPEAL',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

function fail(code: ErrorCode, message: string): { ok: false; error: ApiError } {
  return { ok: false, error: { code, message } };
}

// ---------------------------------------------------------------------------
// repo: 数据访问
// ---------------------------------------------------------------------------

export interface PayslipRepo {
  fetchMyPayslip(period: string): Promise<Payslip>;
  listAppeals(payslipId: string): Promise<PayslipAppeal[]>;
  createAppeal(payslipId: string, reason: string): Promise<PayslipAppeal>;
}

export function createPayslipRepo(http: HttpClient): PayslipRepo {
  return {
    async fetchMyPayslip(period: string): Promise<Payslip> {
      return http.get<Payslip>('/tnet/payslip/me', { period });
    },
    async listAppeals(payslipId: string): Promise<PayslipAppeal[]> {
      return http.get<PayslipAppeal[]>('/tnet/payslip/appeals', { payslipId });
    },
    async createAppeal(payslipId: string, reason: string): Promise<PayslipAppeal> {
      return http.post<PayslipAppeal>('/tnet/payslip/appeals', { payslipId, reason });
    },
  };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
export const MIN_REASON_LENGTH = 5;
export const MAX_REASON_LENGTH = 500;

export function isValidPeriod(period: string): boolean {
  return PERIOD_PATTERN.test(period);
}

export function validateReason(reason: string): Result<string> {
  const trimmed = reason.trim();
  if (trimmed.length < MIN_REASON_LENGTH) {
    return fail(
      ErrorCodes.INVALID_REASON,
      `申诉原因至少 ${MIN_REASON_LENGTH} 个字符`,
    );
  }
  if (trimmed.length > MAX_REASON_LENGTH) {
    return fail(
      ErrorCodes.INVALID_REASON,
      `申诉原因不能超过 ${MAX_REASON_LENGTH} 个字符`,
    );
  }
  return { ok: true, data: trimmed };
}

/** 同一工资条只允许存在一条 pending 申诉（幂等保护）。 */
export function hasPendingAppeal(appeals: PayslipAppeal[]): boolean {
  return appeals.some((a) => a.status === 'pending');
}

// ---------------------------------------------------------------------------
// handler: 入参校验 + 编排
// ---------------------------------------------------------------------------

export interface LoadPayslipInput {
  period: string;
}

export interface LoadPayslipOutput {
  payslip: Payslip;
  appeals: PayslipAppeal[];
}

export async function handleLoadPayslip(
  repo: PayslipRepo,
  input: LoadPayslipInput,
): Promise<Result<LoadPayslipOutput>> {
  if (!isValidPeriod(input.period)) {
    return fail(ErrorCodes.INVALID_PERIOD, '账期格式应为 YYYY-MM');
  }
  try {
    const payslip = await repo.fetchMyPayslip(input.period);
    if (!payslip || typeof payslip.id !== 'string' || payslip.id.length === 0) {
      return fail(ErrorCodes.INVALID_PAYSLIP_ID, '未获取到有效工资条');
    }
    const appeals = await repo.listAppeals(payslip.id);
    return { ok: true, data: { payslip, appeals } };
  } catch (err) {
    return fail(ErrorCodes.NETWORK, toMessage(err));
  }
}

export interface SubmitAppealInput {
  payslipId: string;
  reason: string;
  existingAppeals: PayslipAppeal[];
}

export async function handleSubmitAppeal(
  repo: PayslipRepo,
  input: SubmitAppealInput,
): Promise<Result<PayslipAppeal>> {
  if (typeof input.payslipId !== 'string' || input.payslipId.trim().length === 0) {
    return fail(ErrorCodes.INVALID_PAYSLIP_ID, '工资条 ID 不能为空');
  }
  const reasonResult = validateReason(input.reason);
  if (!reasonResult.ok) {
    return reasonResult;
  }
  if (hasPendingAppeal(input.existingAppeals)) {
    return fail(ErrorCodes.DUPLICATE_APPEAL, '该工资条已有待处理的申诉');
  }
  try {
    const created = await repo.createAppeal(input.payslipId, reasonResult.data);
    return { ok: true, data: created };
  } catch (err) {
    return fail(ErrorCodes.NETWORK, toMessage(err));
  }
}

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return '未知错误';
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

export interface PayslipAppealPageProps {
  http: HttpClient;
  /** 默认账期，缺省为当前月。 */
  initialPeriod?: string;
}

function currentPeriod(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatAmount(n: number): string {
  return n.toFixed(2);
}

export function PayslipAppealPage(props: PayslipAppealPageProps): React.ReactElement {
  const repo = useMemo(() => createPayslipRepo(props.http), [props.http]);
  const [period, setPeriod] = useState<string>(props.initialPeriod ?? currentPeriod());
  const [payslip, setPayslip] = useState<Payslip | null>(null);
  const [appeals, setAppeals] = useState<PayslipAppeal[]>([]);
  const [reason, setReason] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(
    async (targetPeriod: string): Promise<void> => {
      setLoading(true);
      setError(null);
      setNotice('');
      const result = await handleLoadPayslip(repo, { period: targetPeriod });
      setLoading(false);
      if (!result.ok) {
        setPayslip(null);
        setAppeals([]);
        setError(result.error);
        return;
      }
      setPayslip(result.data.payslip);
      setAppeals(result.data.appeals);
    },
    [repo],
  );

  useEffect(() => {
    void load(period);
    // 仅在挂载时按初始账期加载
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (!payslip) {
        setError({ code: ErrorCodes.INVALID_PAYSLIP_ID, message: '请先加载工资条' });
        return;
      }
      setError(null);
      setNotice('');
      const result = await handleSubmitAppeal(repo, {
        payslipId: payslip.id,
        reason,
        existingAppeals: appeals,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setAppeals((prev) => [...prev, result.data]);
      setReason('');
      setNotice('申诉已提交，等待处理');
    },
    [appeals, payslip, reason, repo],
  );

  return (
    <div className="payslip-appeal-page" data-testid="payslip-appeal-page">
      <header className="payslip-appeal-page__header">
        <h1>我的工资条</h1>
        <form
          className="payslip-appeal-page__query"
          onSubmit={(e) => {
            e.preventDefault();
            void load(period);
          }}
        >
          <label htmlFor="payslip-period">账期</label>
          <input
            id="payslip-period"
            data-testid="period-input"
            value={period}
            placeholder="YYYY-MM"
            onChange={(e) => setPeriod(e.target.value)}
          />
          <button type="submit" data-testid="query-button" disabled={loading}>
            {loading ? '查询中…' : '查询'}
          </button>
        </form>
      </header>

      {error ? (
        <div className="payslip-appeal-page__error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {notice ? (
        <div className="payslip-appeal-page__notice" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      {payslip ? (
        <section className="payslip-appeal-page__detail" data-testid="payslip-detail">
          <h2>
            {payslip.period} · {payslip.employeeName}
          </h2>
          <dl>
            <dt>应发合计</dt>
            <dd data-testid="gross-amount">{formatAmount(payslip.grossAmount)}</dd>
            <dt>实发合计</dt>
            <dd data-testid="net-amount">{formatAmount(payslip.netAmount)}</dd>
            <dt>发放日期</dt>
            <dd>{payslip.issuedAt}</dd>
          </dl>
          <table className="payslip-appeal-page__items">
            <thead>
              <tr>
                <th>项目编码</th>
                <th>项目名称</th>
                <th>金额</th>
              </tr>
            </thead>
            <tbody>
              {payslip.items.map((item) => (
                <tr key={item.code}>
                  <td>{item.code}</td>
                  <td>{item.name}</td>
                  <td>{formatAmount(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {payslip ? (
        <section className="payslip-appeal-page__appeal" data-testid="appeal-section">
          <h2>工资条申诉</h2>
          <form onSubmit={(e) => void onSubmit(e)}>
            <label htmlFor="appeal-reason">申诉原因</label>
            <textarea
              id="appeal-reason"
              data-testid="reason-input"
              value={reason}
              maxLength={MAX_REASON_LENGTH}
              onChange={(e) => setReason(e.target.value)}
            />
            <button type="submit" data-testid="submit-appeal">
              提交申诉
            </button>
          </form>
          <ul className="payslip-appeal-page__appeal-list" data-testid="appeal-list">
            {appeals.map((a) => (
              <li key={a.id}>
                <span>{a.createdAt}</span> <span>{a.status}</span> <span>{a.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default PayslipAppealPage;
