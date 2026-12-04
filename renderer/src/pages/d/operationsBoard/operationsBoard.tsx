import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-operationsBoard
 * 经营与生产概览（Operations Board）页面。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端，接真实 API（不 mock）。
 * 页面结构：KPI 概览卡片 + 生产状态分布 + 近期订单/工单列表。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 TNET 域 D.page.operationsBoard 接口对齐）
// ---------------------------------------------------------------------------

export interface OperationsKpi {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly trend: number;
}

export interface ProductionStatusBucket {
  readonly status: string;
  readonly count: number;
}

export interface OperationsOrderRow {
  readonly orderNo: string;
  readonly product: string;
  readonly quantity: number;
  readonly status: string;
  readonly dueDate: string;
}

export interface OperationsBoardData {
  readonly generatedAt: string;
  readonly kpis: readonly OperationsKpi[];
  readonly productionStatus: readonly ProductionStatusBucket[];
  readonly recentOrders: readonly OperationsOrderRow[];
}

/** 类型化 HTTP 客户端的最小契约（由 T-D2-api-client 实现）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
}

export const OPERATIONS_BOARD_ENDPOINT = '/tnet/page/operationsBoard';

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export type OperationsBoardErrorCode =
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR';

export class OperationsBoardError extends Error {
  public readonly code: OperationsBoardErrorCode;

  constructor(code: OperationsBoardErrorCode, message: string) {
    super(message);
    this.name = 'OperationsBoardError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验 / 响应校验（service 层）
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new OperationsBoardError('INVALID_RESPONSE', `字段 ${field} 必须为有限数字`);
  }
  return value;
}

function assertString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new OperationsBoardError('INVALID_RESPONSE', `字段 ${field} 必须为非空字符串`);
  }
  return value;
}

function parseKpi(raw: unknown, index: number): OperationsKpi {
  if (!isRecord(raw)) {
    throw new OperationsBoardError('INVALID_RESPONSE', `kpis[${index}] 必须为对象`);
  }
  return {
    key: assertString(raw.key, `kpis[${index}].key`),
    label: assertString(raw.label, `kpis[${index}].label`),
    value: assertNumber(raw.value, `kpis[${index}].value`),
    unit: typeof raw.unit === 'string' ? raw.unit : '',
    trend: assertNumber(raw.trend, `kpis[${index}].trend`),
  };
}

function parseStatusBucket(raw: unknown, index: number): ProductionStatusBucket {
  if (!isRecord(raw)) {
    throw new OperationsBoardError('INVALID_RESPONSE', `productionStatus[${index}] 必须为对象`);
  }
  return {
    status: assertString(raw.status, `productionStatus[${index}].status`),
    count: assertNumber(raw.count, `productionStatus[${index}].count`),
  };
}

function parseOrderRow(raw: unknown, index: number): OperationsOrderRow {
  if (!isRecord(raw)) {
    throw new OperationsBoardError('INVALID_RESPONSE', `recentOrders[${index}] 必须为对象`);
  }
  return {
    orderNo: assertString(raw.orderNo, `recentOrders[${index}].orderNo`),
    product: assertString(raw.product, `recentOrders[${index}].product`),
    quantity: assertNumber(raw.quantity, `recentOrders[${index}].quantity`),
    status: assertString(raw.status, `recentOrders[${index}].status`),
    dueDate: assertString(raw.dueDate, `recentOrders[${index}].dueDate`),
  };
}

/** 校验并规范化后端响应，非法数据抛 INVALID_RESPONSE。 */
export function parseOperationsBoardData(raw: unknown): OperationsBoardData {
  if (!isRecord(raw)) {
    throw new OperationsBoardError('INVALID_RESPONSE', '响应体必须为对象');
  }
  if (!Array.isArray(raw.kpis)) {
    throw new OperationsBoardError('INVALID_RESPONSE', '字段 kpis 必须为数组');
  }
  if (!Array.isArray(raw.productionStatus)) {
    throw new OperationsBoardError('INVALID_RESPONSE', '字段 productionStatus 必须为数组');
  }
  if (!Array.isArray(raw.recentOrders)) {
    throw new OperationsBoardError('INVALID_RESPONSE', '字段 recentOrders 必须为数组');
  }
  return {
    generatedAt: assertString(raw.generatedAt, 'generatedAt'),
    kpis: raw.kpis.map(parseKpi),
    productionStatus: raw.productionStatus.map(parseStatusBucket),
    recentOrders: raw.recentOrders.map(parseOrderRow),
  };
}

/** 拉取经营与生产概览数据（接真 API）。 */
export async function fetchOperationsBoard(client: ApiClient): Promise<OperationsBoardData> {
  let raw: unknown;
  try {
    raw = await client.get<unknown>(OPERATIONS_BOARD_ENDPOINT);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new OperationsBoardError('NETWORK_ERROR', `请求经营概览失败: ${message}`);
  }
  return parseOperationsBoardData(raw);
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatTrend(trend: number): string {
  const sign = trend > 0 ? '+' : '';
  return `${sign}${trend.toFixed(1)}%`;
}

export function trendColor(trend: number): string {
  if (trend > 0) return '#16a34a';
  if (trend < 0) return '#dc2626';
  return '#6b7280';
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface OperationsBoardProps {
  readonly client: ApiClient;
}

type LoadState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'ready'; readonly data: OperationsBoardData }
  | { readonly kind: 'error'; readonly code: OperationsBoardErrorCode; readonly message: string };

export function OperationsBoard({ client }: OperationsBoardProps): React.ReactElement {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const data = await fetchOperationsBoard(client);
      setState({ kind: 'ready', data });
    } catch (err) {
      if (err instanceof OperationsBoardError) {
        setState({ kind: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setState({ kind: 'error', code: 'NETWORK_ERROR', message });
      }
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxStatusCount = useMemo(() => {
    if (state.kind !== 'ready') return 0;
    return state.data.productionStatus.reduce((max, b) => Math.max(max, b.count), 0);
  }, [state]);

  if (state.kind === 'loading') {
    return (
      <section data-testid="operations-board" aria-busy="true">
        <h1>经营与生产概览</h1>
        <p>加载中…</p>
      </section>
    );
  }

  if (state.kind === 'error') {
    return (
      <section data-testid="operations-board" role="alert">
        <h1>经营与生产概览</h1>
        <p data-testid="operations-board-error">
          加载失败（{state.code}）：{state.message}
        </p>
        <button type="button" onClick={() => void load()}>
          重试
        </button>
      </section>
    );
  }

  const { data } = state;

  return (
    <section data-testid="operations-board">
      <header>
        <h1>经营与生产概览</h1>
        <p data-testid="operations-board-generated-at">数据时间：{data.generatedAt}</p>
      </header>

      <div data-testid="operations-board-kpis" style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {data.kpis.map((kpi) => (
          <article
            key={kpi.key}
            data-testid={`kpi-${kpi.key}`}
            style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 16, minWidth: 160 }}
          >
            <h2 style={{ fontSize: 14, margin: 0, color: '#6b7280' }}>{kpi.label}</h2>
            <p style={{ fontSize: 24, margin: '8px 0', fontWeight: 600 }}>
              {kpi.value}
              <span style={{ fontSize: 12, marginLeft: 4 }}>{kpi.unit}</span>
            </p>
            <p style={{ margin: 0, color: trendColor(kpi.trend), fontSize: 12 }}>
              {formatTrend(kpi.trend)}
            </p>
          </article>
        ))}
      </div>

      <section data-testid="operations-board-production-status" style={{ marginTop: 24 }}>
        <h2>生产状态分布</h2>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {data.productionStatus.map((bucket) => (
            <li key={bucket.status} style={{ marginBottom: 8 }}>
              <span style={{ display: 'inline-block', width: 96 }}>{statusLabel(bucket.status)}</span>
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-block',
                  height: 12,
                  width: maxStatusCount > 0 ? `${(bucket.count / maxStatusCount) * 100}%` : '0%',
                  background: '#3b82f6',
                  borderRadius: 4,
                  verticalAlign: 'middle',
                }}
              />
              <span style={{ marginLeft: 8 }}>{bucket.count}</span>
            </li>
          ))}
        </ul>
      </section>

      <section data-testid="operations-board-recent-orders" style={{ marginTop: 24 }}>
        <h2>近期订单</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>订单号</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>产品</th>
              <th style={{ textAlign: 'right', borderBottom: '1px solid #e5e7eb', padding: 8 }}>数量</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>状态</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 8 }}>交期</th>
            </tr>
          </thead>
          <tbody>
            {data.recentOrders.map((order) => (
              <tr key={order.orderNo} data-testid={`order-${order.orderNo}`}>
                <td style={{ padding: 8 }}>{order.orderNo}</td>
                <td style={{ padding: 8 }}>{order.product}</td>
                <td style={{ padding: 8, textAlign: 'right' }}>{order.quantity}</td>
                <td style={{ padding: 8 }}>{statusLabel(order.status)}</td>
                <td style={{ padding: 8 }}>{order.dueDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  );
}

export default OperationsBoard;
