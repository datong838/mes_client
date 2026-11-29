import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.unstartedDemand
 * 未产订单型材与棒量 页面（模块 TNET，域 page）
 *
 * 页面职责：
 *  - 展示「未产订单」的型材（profile）与棒量（bar quantity）汇总
 *  - 通过类型化 HTTP 客户端调用真实 API（不 mock）
 *  - 提供筛选（客户、日期区间）与刷新
 */

export interface UnstartedDemandRow {
  orderNo: string;
  customerName: string;
  profileCode: string;
  profileName: string;
  material: string;
  barQuantity: number;
  weightKg: number;
  deliveryDate: string;
}

export interface UnstartedDemandQuery {
  customerName?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface UnstartedDemandResponse {
  rows: UnstartedDemandRow[];
  totalBarQuantity: number;
  totalWeightKg: number;
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export interface UnstartedDemandPageProps {
  /** 类型化 HTTP 客户端（来自 T-D2-api-client），必须接真 API */
  httpClient: HttpClientLike;
  /** 可选：初始筛选条件 */
  initialQuery?: UnstartedDemandQuery;
}

export const UNSTARTED_DEMAND_API_PATH = '/api/tnet/page/unstartedDemand';

export class UnstartedDemandValidationError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'UnstartedDemandValidationError';
    this.code = code;
  }
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 入参校验：handler 层职责，非法参数抛带错误码的异常 */
export function validateQuery(query: UnstartedDemandQuery): UnstartedDemandQuery {
  const normalized: UnstartedDemandQuery = {};
  if (query.customerName !== undefined && query.customerName !== null) {
    const name = String(query.customerName).trim();
    if (name.length > 100) {
      throw new UnstartedDemandValidationError('E_PARAM_CUSTOMER_TOO_LONG', '客户名称长度不能超过 100');
    }
    if (name.length > 0) {
      normalized.customerName = name;
    }
  }
  if (query.dateFrom !== undefined && query.dateFrom !== null && String(query.dateFrom).length > 0) {
    const from = String(query.dateFrom).trim();
    if (!DATE_PATTERN.test(from)) {
      throw new UnstartedDemandValidationError('E_PARAM_DATE_FROM', '开始日期格式必须为 YYYY-MM-DD');
    }
    normalized.dateFrom = from;
  }
  if (query.dateTo !== undefined && query.dateTo !== null && String(query.dateTo).length > 0) {
    const to = String(query.dateTo).trim();
    if (!DATE_PATTERN.test(to)) {
      throw new UnstartedDemandValidationError('E_PARAM_DATE_TO', '结束日期格式必须为 YYYY-MM-DD');
    }
    normalized.dateTo = to;
  }
  if (normalized.dateFrom && normalized.dateTo && normalized.dateFrom > normalized.dateTo) {
    throw new UnstartedDemandValidationError('E_PARAM_DATE_RANGE', '开始日期不能晚于结束日期');
  }
  return normalized;
}

/** service 层：调用真实 API 并做响应结构校验 */
export async function fetchUnstartedDemand(
  httpClient: HttpClientLike,
  query: UnstartedDemandQuery,
): Promise<UnstartedDemandResponse> {
  const validQuery = validateQuery(query);
  const params: Record<string, string | number | undefined> = {};
  if (validQuery.customerName) params.customerName = validQuery.customerName;
  if (validQuery.dateFrom) params.dateFrom = validQuery.dateFrom;
  if (validQuery.dateTo) params.dateTo = validQuery.dateTo;

  const raw = await httpClient.get<UnstartedDemandResponse>(UNSTARTED_DEMAND_API_PATH, params);
  if (!raw || !Array.isArray(raw.rows)) {
    throw new UnstartedDemandValidationError('E_RESPONSE_INVALID', '服务端返回数据结构非法');
  }
  const rows = raw.rows.map((row) => ({
    orderNo: String(row.orderNo ?? ''),
    customerName: String(row.customerName ?? ''),
    profileCode: String(row.profileCode ?? ''),
    profileName: String(row.profileName ?? ''),
    material: String(row.material ?? ''),
    barQuantity: Number(row.barQuantity ?? 0),
    weightKg: Number(row.weightKg ?? 0),
    deliveryDate: String(row.deliveryDate ?? ''),
  }));
  const totalBarQuantity = rows.reduce((sum, r) => sum + r.barQuantity, 0);
  const totalWeightKg = rows.reduce((sum, r) => sum + r.weightKg, 0);
  return { rows, totalBarQuantity, totalWeightKg };
}

export function UnstartedDemandPage(props: UnstartedDemandPageProps): React.ReactElement {
  const { httpClient, initialQuery } = props;
  const [customerName, setCustomerName] = useState<string>(initialQuery?.customerName ?? '');
  const [dateFrom, setDateFrom] = useState<string>(initialQuery?.dateFrom ?? '');
  const [dateTo, setDateTo] = useState<string>(initialQuery?.dateTo ?? '');
  const [data, setData] = useState<UnstartedDemandResponse>({ rows: [], totalBarQuantity: 0, totalWeightKg: 0 });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchUnstartedDemand(httpClient, { customerName, dateFrom, dateTo });
      setData(result);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(err.code ? `${err.code}: ${err.message ?? ''}` : err.message ?? '加载失败');
    } finally {
      setLoading(false);
    }
  }, [httpClient, customerName, dateFrom, dateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(
    () => ({
      rowCount: data.rows.length,
      totalBarQuantity: data.totalBarQuantity,
      totalWeightKg: data.totalWeightKg,
    }),
    [data],
  );

  return (
    <div className="page-unstarted-demand" data-testid="page-unstarted-demand">
      <header className="page-header">
        <h1>未产订单型材与棒量</h1>
      </header>

      <section className="filters" data-testid="filters">
        <label>
          客户名称
          <input
            data-testid="filter-customer"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="请输入客户名称"
          />
        </label>
        <label>
          开始日期
          <input
            data-testid="filter-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </label>
        <label>
          结束日期
          <input
            data-testid="filter-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </label>
        <button type="button" data-testid="btn-refresh" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}

      <section className="summary" data-testid="summary">
        <span>订单行数：{summary.rowCount}</span>
        <span>棒量合计：{summary.totalBarQuantity}</span>
        <span>重量合计(kg)：{summary.totalWeightKg.toFixed(2)}</span>
      </section>

      <table className="grid" data-testid="grid">
        <thead>
          <tr>
            <th>订单号</th>
            <th>客户</th>
            <th>型材编码</th>
            <th>型材名称</th>
            <th>材质</th>
            <th>棒量</th>
            <th>重量(kg)</th>
            <th>交期</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.length === 0 ? (
            <tr>
              <td colSpan={8} data-testid="empty">
                暂无未产订单数据
              </td>
            </tr>
          ) : (
            data.rows.map((row, idx) => (
              <tr key={`${row.orderNo}-${row.profileCode}-${idx}`} data-testid="row">
                <td>{row.orderNo}</td>
                <td>{row.customerName}</td>
                <td>{row.profileCode}</td>
                <td>{row.profileName}</td>
                <td>{row.material}</td>
                <td>{row.barQuantity}</td>
                <td>{row.weightKg.toFixed(2)}</td>
                <td>{row.deliveryDate}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default UnstartedDemandPage;
