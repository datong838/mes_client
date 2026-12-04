import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface BatchDetailLine {
  lineId: string;
  sku: string;
  productName: string;
  quantity: number;
  unit: string;
  warehouseCode: string;
  remark?: string;
}

export interface BatchDetail {
  batchId: string;
  orderNo: string;
  customerName: string;
  status: 'PENDING' | 'PREPARING' | 'READY' | 'SHIPPED';
  plannedShipDate: string;
  lines: BatchDetailLine[];
}

export interface OrderPreparationApi {
  fetchBatchDetail(batchId: string): Promise<BatchDetail>;
  confirmPreparation(batchId: string, idempotencyKey: string): Promise<BatchDetail>;
}

export type PageErrorCode =
  | 'INVALID_BATCH_ID'
  | 'NETWORK_ERROR'
  | 'CONFIRM_FAILED'
  | 'INVALID_RESPONSE';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

export interface OrderPreparationProps {
  api: OrderPreparationApi;
  batchId: string;
  onError?: (error: PageError) => void;
}

const BATCH_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function validateBatchId(batchId: string): PageError | null {
  if (typeof batchId !== 'string' || !BATCH_ID_PATTERN.test(batchId)) {
    return { code: 'INVALID_BATCH_ID', message: '批次号格式非法，仅允许字母、数字、下划线与短横线（1-64 位）' };
  }
  return null;
}

function isBatchDetail(value: unknown): value is BatchDetail {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.batchId === 'string' &&
    typeof v.orderNo === 'string' &&
    typeof v.customerName === 'string' &&
    typeof v.status === 'string' &&
    typeof v.plannedShipDate === 'string' &&
    Array.isArray(v.lines)
  );
}

function makeIdempotencyKey(batchId: string): string {
  return `orderPreparation:${batchId}:confirm`;
}

export function OrderPreparationPage(props: OrderPreparationProps): React.ReactElement {
  const { api, batchId, onError } = props;
  const [detail, setDetail] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [confirming, setConfirming] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [confirmed, setConfirmed] = useState<boolean>(false);

  const reportError = useCallback(
    (err: PageError) => {
      setError(err);
      if (onError) onError(err);
    },
    [onError],
  );

  const load = useCallback(async () => {
    const invalid = validateBatchId(batchId);
    if (invalid) {
      reportError(invalid);
      setDetail(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await api.fetchBatchDetail(batchId);
      if (!isBatchDetail(result)) {
        reportError({ code: 'INVALID_RESPONSE', message: '服务端返回的批次明细结构非法' });
        setDetail(null);
        return;
      }
      setDetail(result);
    } catch (e) {
      reportError({ code: 'NETWORK_ERROR', message: e instanceof Error ? e.message : '加载批次明细失败' });
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [api, batchId, reportError]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleConfirm = useCallback(async () => {
    const invalid = validateBatchId(batchId);
    if (invalid) {
      reportError(invalid);
      return;
    }
    if (confirming || confirmed) return;
    setConfirming(true);
    setError(null);
    try {
      const result = await api.confirmPreparation(batchId, makeIdempotencyKey(batchId));
      if (!isBatchDetail(result)) {
        reportError({ code: 'INVALID_RESPONSE', message: '服务端返回的确认结果结构非法' });
        return;
      }
      setDetail(result);
      setConfirmed(true);
    } catch (e) {
      reportError({ code: 'CONFIRM_FAILED', message: e instanceof Error ? e.message : '确认备货失败' });
    } finally {
      setConfirming(false);
    }
  }, [api, batchId, confirming, confirmed, reportError]);

  const totalQuantity = useMemo(() => {
    if (!detail) return 0;
    return detail.lines.reduce((sum, line) => sum + (Number.isFinite(line.quantity) ? line.quantity : 0), 0);
  }, [detail]);

  return (
    <div className="order-preparation-page" data-testid="order-preparation-page">
      <header className="order-preparation-header">
        <h1>交付准备 · 批次明细</h1>
        <div className="order-preparation-meta">批次号：{batchId}</div>
      </header>

      {error ? (
        <div className="order-preparation-error" role="alert" data-testid="order-preparation-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? <div data-testid="order-preparation-loading">加载中…</div> : null}

      {!loading && detail ? (
        <section className="order-preparation-detail">
          <dl className="order-preparation-summary">
            <dt>订单号</dt>
            <dd data-testid="order-no">{detail.orderNo}</dd>
            <dt>客户</dt>
            <dd data-testid="customer-name">{detail.customerName}</dd>
            <dt>状态</dt>
            <dd data-testid="batch-status">{statusLabel(detail.status)}</dd>
            <dt>计划发运日</dt>
            <dd data-testid="planned-ship-date">{detail.plannedShipDate}</dd>
            <dt>总数量</dt>
            <dd data-testid="total-quantity">{totalQuantity}</dd>
          </dl>

          <table className="order-preparation-lines">
            <thead>
              <tr>
                <th>行号</th>
                <th>SKU</th>
                <th>品名</th>
                <th>数量</th>
                <th>单位</th>
                <th>仓库</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {detail.lines.map((line) => (
                <tr key={line.lineId} data-testid={`line-${line.lineId}`}>
                  <td>{line.lineId}</td>
                  <td>{line.sku}</td>
                  <td>{line.productName}</td>
                  <td>{line.quantity}</td>
                  <td>{line.unit}</td>
                  <td>{line.warehouseCode}</td>
                  <td>{line.remark ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="order-preparation-actions">
            <button
              type="button"
              data-testid="confirm-preparation"
              disabled={confirming || confirmed}
              onClick={() => void handleConfirm()}
            >
              {confirmed ? '已确认备货' : confirming ? '确认中…' : '确认备货'}
            </button>
            <button type="button" data-testid="reload" onClick={() => void load()} disabled={loading}>
              刷新
            </button>
          </div>
        </section>
      ) : null}

      {!loading && !detail && !error ? (
        <div data-testid="order-preparation-empty">暂无批次明细</div>
      ) : null}
    </div>
  );
}

export default OrderPreparationPage;

// ── 真服务接线（M4-映射台账：page/orderPreparation/{batchId} 与 …/confirm）─────
// 形状口径：page 聚合层不套信封（server.ts「page 层形状由 page 模块自证」），
// 这里同样做加法式兼容——有 code 字段按信封解，没有就视为 data。
export interface HttpOrderPreparationApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpOrderPreparationApi(
  options: HttpOrderPreparationApiOptions,
): OrderPreparationApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(url: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try {
      res = await fetchImpl(url, init);
    } catch (err) {
      throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`);
    }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  return {
    async fetchBatchDetail(rawBatchId: string): Promise<BatchDetail> {
      const batchId = validateBatchId(rawBatchId);
      if (batchId) throw new Error(batchId.message);
      const data = await call(`${baseUrl}/api/tnet/page/orderPreparation/${encodeURIComponent(rawBatchId.trim())}`);
      if (!isBatchDetail(data)) throw new Error('响应数据非法');
      return data;
    },
    async confirmPreparation(rawBatchId: string, idempotencyKey: string): Promise<BatchDetail> {
      const batchId = validateBatchId(rawBatchId);
      if (batchId) throw new Error(batchId.message);
      const data = await call(`${baseUrl}/api/tnet/page/orderPreparation/${encodeURIComponent(rawBatchId.trim())}/confirm`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ idempotencyKey }),
      });
      if (!isBatchDetail(data)) throw new Error('响应数据非法');
      return data;
    },
  };
}
