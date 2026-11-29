import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.salesRiskOverview
 * 订单履约风险与交接 页面
 *
 * 数据来源：T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面结构：风险概览卡片 + 风险订单列表 + 交接记录列表。
 */

export type RiskLevel = 'high' | 'medium' | 'low';

export interface SalesRiskOrder {
  orderId: string;
  customerName: string;
  amount: number;
  currency: string;
  riskLevel: RiskLevel;
  riskReason: string;
  deliveryDate: string;
  owner: string;
}

export interface HandoverRecord {
  handoverId: string;
  orderId: string;
  fromOwner: string;
  toOwner: string;
  handoverAt: string;
  note: string;
}

export interface SalesRiskOverviewData {
  generatedAt: string;
  totalOrders: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  orders: SalesRiskOrder[];
  handovers: HandoverRecord[];
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const SALES_RISK_OVERVIEW_ENDPOINT = '/api/tnet/page/salesRiskOverview';

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; data: SalesRiskOverviewData };

export class SalesRiskOverviewError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'SalesRiskOverviewError';
    this.code = code;
  }
}

const RISK_LEVELS: readonly RiskLevel[] = ['high', 'medium', 'low'];

function isRiskLevel(value: unknown): value is RiskLevel {
  return typeof value === 'string' && (RISK_LEVELS as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new SalesRiskOverviewError('E_SCHEMA', `字段 ${field} 应为字符串`);
  }
  return value;
}

function assertNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new SalesRiskOverviewError('E_SCHEMA', `字段 ${field} 应为有限数字`);
  }
  return value;
}

function parseOrder(raw: unknown, index: number): SalesRiskOrder {
  if (!isRecord(raw)) {
    throw new SalesRiskOverviewError('E_SCHEMA', `orders[${index}] 应为对象`);
  }
  if (!isRiskLevel(raw.riskLevel)) {
    throw new SalesRiskOverviewError('E_SCHEMA', `orders[${index}].riskLevel 非法`);
  }
  return {
    orderId: assertString(raw.orderId, `orders[${index}].orderId`),
    customerName: assertString(raw.customerName, `orders[${index}].customerName`),
    amount: assertNumber(raw.amount, `orders[${index}].amount`),
    currency: assertString(raw.currency, `orders[${index}].currency`),
    riskLevel: raw.riskLevel,
    riskReason: assertString(raw.riskReason, `orders[${index}].riskReason`),
    deliveryDate: assertString(raw.deliveryDate, `orders[${index}].deliveryDate`),
    owner: assertString(raw.owner, `orders[${index}].owner`),
  };
}

function parseHandover(raw: unknown, index: number): HandoverRecord {
  if (!isRecord(raw)) {
    throw new SalesRiskOverviewError('E_SCHEMA', `handovers[${index}] 应为对象`);
  }
  return {
    handoverId: assertString(raw.handoverId, `handovers[${index}].handoverId`),
    orderId: assertString(raw.orderId, `handovers[${index}].orderId`),
    fromOwner: assertString(raw.fromOwner, `handovers[${index}].fromOwner`),
    toOwner: assertString(raw.toOwner, `handovers[${index}].toOwner`),
    handoverAt: assertString(raw.handoverAt, `handovers[${index}].handoverAt`),
    note: assertString(raw.note, `handovers[${index}].note`),
  };
}

/** 校验并归一化服务端返回，非法数据抛 E_SCHEMA。 */
export function parseSalesRiskOverview(raw: unknown): SalesRiskOverviewData {
  if (!isRecord(raw)) {
    throw new SalesRiskOverviewError('E_SCHEMA', '响应体应为对象');
  }
  if (!Array.isArray(raw.orders)) {
    throw new SalesRiskOverviewError('E_SCHEMA', 'orders 应为数组');
  }
  if (!Array.isArray(raw.handovers)) {
    throw new SalesRiskOverviewError('E_SCHEMA', 'handovers 应为数组');
  }
  return {
    generatedAt: assertString(raw.generatedAt, 'generatedAt'),
    totalOrders: assertNumber(raw.totalOrders, 'totalOrders'),
    highRiskCount: assertNumber(raw.highRiskCount, 'highRiskCount'),
    mediumRiskCount: assertNumber(raw.mediumRiskCount, 'mediumRiskCount'),
    lowRiskCount: assertNumber(raw.lowRiskCount, 'lowRiskCount'),
    orders: raw.orders.map(parseOrder),
    handovers: raw.handovers.map(parseHandover),
  };
}

/** 入参校验：查询参数（可选风险等级过滤）。 */
export interface SalesRiskOverviewQuery {
  riskLevel?: RiskLevel;
}

export function validateQuery(query: SalesRiskOverviewQuery): Record<string, string | undefined> {
  if (query.riskLevel !== undefined && !isRiskLevel(query.riskLevel)) {
    throw new SalesRiskOverviewError('E_INVALID_PARAM', `riskLevel 非法: ${String(query.riskLevel)}`);
  }
  return { riskLevel: query.riskLevel };
}

/** service：调用真 API 并校验。 */
export async function fetchSalesRiskOverview(
  client: ApiClient,
  query: SalesRiskOverviewQuery = {},
): Promise<SalesRiskOverviewData> {
  const params = validateQuery(query);
  const raw = await client.get<unknown>(SALES_RISK_OVERVIEW_ENDPOINT, params);
  return parseSalesRiskOverview(raw);
}

export interface SalesRiskOverviewProps {
  client: ApiClient;
  initialRiskLevel?: RiskLevel;
}

const RISK_LABEL: Record<RiskLevel, string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险',
};

const RISK_COLOR: Record<RiskLevel, string> = {
  high: '#d93025',
  medium: '#e37400',
  low: '#188038',
};

function formatAmount(amount: number, currency: string): string {
  return `${currency} ${amount.toFixed(2)}`;
}

export function SalesRiskOverview({ client, initialRiskLevel }: SalesRiskOverviewProps): JSX.Element {
  const [riskLevel, setRiskLevel] = useState<RiskLevel | undefined>(initialRiskLevel);
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const load = useCallback(
    async (level: RiskLevel | undefined) => {
      setState({ status: 'loading' });
      try {
        const data = await fetchSalesRiskOverview(client, level ? { riskLevel: level } : {});
        setState({ status: 'ready', data });
      } catch (err) {
        if (err instanceof SalesRiskOverviewError) {
          setState({ status: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({ status: 'error', code: 'E_NETWORK', message });
        }
      }
    },
    [client],
  );

  useEffect(() => {
    void load(riskLevel);
  }, [load, riskLevel]);

  const orders = useMemo(() => {
    if (state.status !== 'ready') return [];
    return state.data.orders;
  }, [state]);

  const handovers = useMemo(() => {
    if (state.status !== 'ready') return [];
    return state.data.handovers;
  }, [state]);

  return (
    <div className="sales-risk-overview" data-testid="sales-risk-overview">
      <header className="sales-risk-overview__header">
        <h1>订单履约风险与交接</h1>
        <div className="sales-risk-overview__filters">
          <label htmlFor="risk-level-filter">风险等级</label>
          <select
            id="risk-level-filter"
            data-testid="risk-level-filter"
            value={riskLevel ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              setRiskLevel(v === '' ? undefined : (v as RiskLevel));
            }}
          >
            <option value="">全部</option>
            <option value="high">高风险</option>
            <option value="medium">中风险</option>
            <option value="low">低风险</option>
          </select>
          <button
            type="button"
            data-testid="refresh-button"
            onClick={() => void load(riskLevel)}
            disabled={state.status === 'loading'}
          >
            刷新
          </button>
        </div>
      </header>

      {state.status === 'loading' && (
        <div className="sales-risk-overview__loading" data-testid="loading">
          加载中…
        </div>
      )}

      {state.status === 'error' && (
        <div className="sales-risk-overview__error" data-testid="error" role="alert">
          加载失败 [{state.code}]：{state.message}
        </div>
      )}

      {state.status === 'ready' && (
        <>
          <section className="sales-risk-overview__summary" data-testid="summary">
            <div className="summary-card" data-testid="summary-total">
              <span className="summary-card__label">订单总数</span>
              <span className="summary-card__value">{state.data.totalOrders}</span>
            </div>
            <div className="summary-card" data-testid="summary-high">
              <span className="summary-card__label">高风险</span>
              <span className="summary-card__value" style={{ color: RISK_COLOR.high }}>
                {state.data.highRiskCount}
              </span>
            </div>
            <div className="summary-card" data-testid="summary-medium">
              <span className="summary-card__label">中风险</span>
              <span className="summary-card__value" style={{ color: RISK_COLOR.medium }}>
                {state.data.mediumRiskCount}
              </span>
            </div>
            <div className="summary-card" data-testid="summary-low">
              <span className="summary-card__label">低风险</span>
              <span className="summary-card__value" style={{ color: RISK_COLOR.low }}>
                {state.data.lowRiskCount}
              </span>
            </div>
            <div className="summary-card" data-testid="summary-generated-at">
              <span className="summary-card__label">生成时间</span>
              <span className="summary-card__value">{state.data.generatedAt}</span>
            </div>
          </section>

          <section className="sales-risk-overview__orders">
            <h2>风险订单</h2>
            {orders.length === 0 ? (
              <p data-testid="orders-empty">暂无风险订单</p>
            ) : (
              <table data-testid="orders-table">
                <thead>
                  <tr>
                    <th>订单号</th>
                    <th>客户</th>
                    <th>金额</th>
                    <th>风险等级</th>
                    <th>风险原因</th>
                    <th>交付日期</th>
                    <th>负责人</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.orderId} data-testid={`order-row-${o.orderId}`}>
                      <td>{o.orderId}</td>
                      <td>{o.customerName}</td>
                      <td>{formatAmount(o.amount, o.currency)}</td>
                      <td style={{ color: RISK_COLOR[o.riskLevel] }}>{RISK_LABEL[o.riskLevel]}</td>
                      <td>{o.riskReason}</td>
                      <td>{o.deliveryDate}</td>
                      <td>{o.owner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="sales-risk-overview__handovers">
            <h2>交接记录</h2>
            {handovers.length === 0 ? (
              <p data-testid="handovers-empty">暂无交接记录</p>
            ) : (
              <table data-testid="handovers-table">
                <thead>
                  <tr>
                    <th>交接单号</th>
                    <th>订单号</th>
                    <th>交出人</th>
                    <th>接收人</th>
                    <th>交接时间</th>
                    <th>备注</th>
                  </tr>
                </thead>
                <tbody>
                  {handovers.map((h) => (
                    <tr key={h.handoverId} data-testid={`handover-row-${h.handoverId}`}>
                      <td>{h.handoverId}</td>
                      <td>{h.orderId}</td>
                      <td>{h.fromOwner}</td>
                      <td>{h.toOwner}</td>
                      <td>{h.handoverAt}</td>
                      <td>{h.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default SalesRiskOverview;
