import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.energyAllocation —— 本部门能源用量 / 能源分配页面
 *
 * 数据来源：真实后端 API（T-D2-api-client 类型化 HTTP 客户端）
 * 后端接口：T-energy.allocateApproved（cloud/server/src/energy/allocateApproved）
 *
 * 页面职责：
 *  - 展示本部门各能源介质（电/水/气/汽）的分配量与已用量
 *  - 支持按月份查询
 *  - 支持提交能源分配申请（幂等：同一 requestId 重复提交不会重复落库）
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type EnergyMedium = 'electricity' | 'water' | 'gas' | 'steam';

export interface EnergyAllocationItem {
  medium: EnergyMedium;
  mediumLabel: string;
  allocated: number;
  used: number;
  unit: string;
}

export interface EnergyAllocationSummary {
  departmentId: string;
  departmentName: string;
  period: string; // YYYY-MM
  items: EnergyAllocationItem[];
}

export interface AllocateApprovedRequest {
  requestId: string;
  departmentId: string;
  period: string;
  medium: EnergyMedium;
  amount: number;
}

export interface AllocateApprovedResponse {
  requestId: string;
  allocationId: string;
  accepted: boolean;
  duplicated: boolean;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const EnergyAllocationErrorCode = {
  INVALID_PERIOD: 'E_INVALID_PERIOD',
  INVALID_DEPARTMENT: 'E_INVALID_DEPARTMENT',
  INVALID_MEDIUM: 'E_INVALID_MEDIUM',
  INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  INVALID_REQUEST_ID: 'E_INVALID_REQUEST_ID',
  FETCH_FAILED: 'E_FETCH_FAILED',
  SUBMIT_FAILED: 'E_SUBMIT_FAILED',
} as const;

export type EnergyAllocationErrorCode =
  (typeof EnergyAllocationErrorCode)[keyof typeof EnergyAllocationErrorCode];

export class EnergyAllocationError extends Error {
  public readonly code: EnergyAllocationErrorCode;
  constructor(code: EnergyAllocationErrorCode, message: string) {
    super(message);
    this.name = 'EnergyAllocationError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 校验（handler 层：入参校验）                                        */
/* ------------------------------------------------------------------ */

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const MEDIA: readonly EnergyMedium[] = ['electricity', 'water', 'gas', 'steam'];

export function validatePeriod(period: string): void {
  if (typeof period !== 'string' || !PERIOD_RE.test(period)) {
    throw new EnergyAllocationError(
      EnergyAllocationErrorCode.INVALID_PERIOD,
      `period 必须为 YYYY-MM 格式，收到: ${String(period)}`,
    );
  }
}

export function validateDepartmentId(departmentId: string): void {
  if (typeof departmentId !== 'string' || departmentId.trim().length === 0) {
    throw new EnergyAllocationError(
      EnergyAllocationErrorCode.INVALID_DEPARTMENT,
      'departmentId 不能为空',
    );
  }
}

export function validateMedium(medium: string): asserts medium is EnergyMedium {
  if (!MEDIA.includes(medium as EnergyMedium)) {
    throw new EnergyAllocationError(
      EnergyAllocationErrorCode.INVALID_MEDIUM,
      `medium 非法，允许值: ${MEDIA.join(',')}，收到: ${String(medium)}`,
    );
  }
}

export function validateAmount(amount: number): void {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw new EnergyAllocationError(
      EnergyAllocationErrorCode.INVALID_AMOUNT,
      `amount 必须为正数，收到: ${String(amount)}`,
    );
  }
}

export function validateRequestId(requestId: string): void {
  if (typeof requestId !== 'string' || requestId.trim().length < 8) {
    throw new EnergyAllocationError(
      EnergyAllocationErrorCode.INVALID_REQUEST_ID,
      'requestId 长度至少 8 位',
    );
  }
}

/* ------------------------------------------------------------------ */
/* Service 层                                                          */
/* ------------------------------------------------------------------ */

export interface EnergyAllocationService {
  fetchSummary(departmentId: string, period: string): Promise<EnergyAllocationSummary>;
  submitAllocation(req: AllocateApprovedRequest): Promise<AllocateApprovedResponse>;
}

export function createEnergyAllocationService(api: ApiClient): EnergyAllocationService {
  return {
    async fetchSummary(departmentId: string, period: string): Promise<EnergyAllocationSummary> {
      validateDepartmentId(departmentId);
      validatePeriod(period);
      try {
        return await api.get<EnergyAllocationSummary>('/api/energy/allocation/summary', {
          departmentId,
          period,
        });
      } catch (err) {
        throw new EnergyAllocationError(
          EnergyAllocationErrorCode.FETCH_FAILED,
          `获取能源用量失败: ${(err as Error).message}`,
        );
      }
    },

    async submitAllocation(req: AllocateApprovedRequest): Promise<AllocateApprovedResponse> {
      validateRequestId(req.requestId);
      validateDepartmentId(req.departmentId);
      validatePeriod(req.period);
      validateMedium(req.medium);
      validateAmount(req.amount);
      try {
        return await api.post<AllocateApprovedResponse>('/api/energy/allocateApproved', req);
      } catch (err) {
        throw new EnergyAllocationError(
          EnergyAllocationErrorCode.SUBMIT_FAILED,
          `提交能源分配失败: ${(err as Error).message}`,
        );
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* 工具                                                                */
/* ------------------------------------------------------------------ */

export function currentPeriod(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function usageRatio(item: EnergyAllocationItem): number {
  if (item.allocated <= 0) return 0;
  return Math.min(1, item.used / item.allocated);
}

export function formatNumber(n: number): string {
  return n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

/* ------------------------------------------------------------------ */
/* 组件                                                                */
/* ------------------------------------------------------------------ */

export interface EnergyAllocationPageProps {
  api: ApiClient;
  departmentId: string;
  departmentName?: string;
  initialPeriod?: string;
}

export function EnergyAllocationPage(props: EnergyAllocationPageProps): React.ReactElement {
  const { api, departmentId, departmentName, initialPeriod } = props;
  const service = useMemo(() => createEnergyAllocationService(api), [api]);

  const [period, setPeriod] = useState<string>(initialPeriod ?? currentPeriod());
  const [summary, setSummary] = useState<EnergyAllocationSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [medium, setMedium] = useState<EnergyMedium>('electricity');
  const [amount, setAmount] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await service.fetchSummary(departmentId, period);
      setSummary(data);
    } catch (err) {
      setError((err as Error).message);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [service, departmentId, period]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setNotice(null);
      setError(null);
      const parsed = Number(amount);
      const requestId = `${departmentId}-${period}-${medium}-${Date.now()}`;
      setSubmitting(true);
      try {
        const res = await service.submitAllocation({
          requestId,
          departmentId,
          period,
          medium,
          amount: parsed,
        });
        setNotice(
          res.duplicated
            ? `请求已受理（幂等命中，allocationId=${res.allocationId}）`
            : `提交成功（allocationId=${res.allocationId}）`,
        );
        setAmount('');
        await load();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSubmitting(false);
      }
    },
    [service, departmentId, period, medium, amount, load],
  );

  const items = summary?.items ?? [];

  return (
    <div className="energy-allocation-page" data-testid="energy-allocation-page">
      <header className="energy-allocation-page__header">
        <h1>本部门能源用量</h1>
        <p className="energy-allocation-page__dept">
          {departmentName ?? summary?.departmentName ?? departmentId}
        </p>
      </header>

      <section className="energy-allocation-page__filters">
        <label>
          统计月份
          <input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            data-testid="period-input"
          />
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null && (
        <div className="energy-allocation-page__error" role="alert" data-testid="error-banner">
          {error}
        </div>
      )}
      {notice !== null && (
        <div className="energy-allocation-page__notice" data-testid="notice-banner">
          {notice}
        </div>
      )}

      <table className="energy-allocation-page__table" data-testid="allocation-table">
        <thead>
          <tr>
            <th>能源介质</th>
            <th>分配量</th>
            <th>已用量</th>
            <th>使用率</th>
            <th>单位</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading && (
            <tr>
              <td colSpan={5} className="energy-allocation-page__empty">
                暂无数据
              </td>
            </tr>
          )}
          {items.map((item) => (
            <tr key={item.medium} data-testid={`row-${item.medium}`}>
              <td>{item.mediumLabel}</td>
              <td>{formatNumber(item.allocated)}</td>
              <td>{formatNumber(item.used)}</td>
              <td>{(usageRatio(item) * 100).toFixed(1)}%</td>
              <td>{item.unit}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="energy-allocation-page__form" onSubmit={(e) => void onSubmit(e)}>
        <h2>新增能源分配</h2>
        <label>
          能源介质
          <select
            value={medium}
            onChange={(e) => setMedium(e.target.value as EnergyMedium)}
            data-testid="medium-select"
          >
            <option value="electricity">电</option>
            <option value="water">水</option>
            <option value="gas">气</option>
            <option value="steam">汽</option>
          </select>
        </label>
        <label>
          分配量
          <input
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            data-testid="amount-input"
          />
        </label>
        <button type="submit" disabled={submitting} data-testid="submit-button">
          {submitting ? '提交中…' : '提交'}
        </button>
      </form>
    </div>
  );
}

export default EnergyAllocationPage;
