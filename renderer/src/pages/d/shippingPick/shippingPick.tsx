import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.shippingPick — 发货拣配预览页面
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面职责：
 *   1. 输入发货单号 / 仓库编码，调用预览接口拉取拣配明细。
 *   2. 展示拣配行（SKU、库位、应拣/已拣数量、状态）。
 *   3. 支持「确认拣配」提交，带幂等键，重复提交返回同一结果。
 */

export interface ShippingPickLine {
  lineId: string;
  sku: string;
  skuName: string;
  locationCode: string;
  plannedQty: number;
  pickedQty: number;
  status: 'PENDING' | 'PICKED' | 'SHORT';
}

export interface ShippingPickPreview {
  shipmentNo: string;
  warehouseCode: string;
  lines: ShippingPickLine[];
  totalPlannedQty: number;
  totalPickedQty: number;
}

export interface ShippingPickConfirmResult {
  shipmentNo: string;
  confirmed: boolean;
  idempotentReplay: boolean;
  confirmedAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ShippingPickApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ShippingPickApiError';
    this.code = code;
  }
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现并注入）。 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

export interface ShippingPickApi {
  preview(shipmentNo: string, warehouseCode: string): Promise<ShippingPickPreview>;
  confirm(shipmentNo: string, idempotencyKey: string): Promise<ShippingPickConfirmResult>;
}

export function createShippingPickApi(http: TypedHttpClient): ShippingPickApi {
  return {
    async preview(shipmentNo: string, warehouseCode: string): Promise<ShippingPickPreview> {
      const res = await http.get<ShippingPickPreview>('/api/delivery/shipping-pick/preview', {
        shipmentNo,
        warehouseCode,
      });
      return res;
    },
    async confirm(shipmentNo: string, idempotencyKey: string): Promise<ShippingPickConfirmResult> {
      const res = await http.post<ShippingPickConfirmResult>(
        '/api/delivery/shipping-pick/confirm',
        { shipmentNo },
        { 'Idempotency-Key': idempotencyKey },
      );
      return res;
    },
  };
}

/** 入参校验：发货单号非空且符合格式；仓库编码非空。 */
export function validatePreviewInput(
  shipmentNo: string,
  warehouseCode: string,
): ApiErrorShape | null {
  const no = shipmentNo.trim();
  const wh = warehouseCode.trim();
  if (no.length === 0) {
    return { code: 'E_SHIPMENT_NO_REQUIRED', message: '发货单号不能为空' };
  }
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(no)) {
    return { code: 'E_SHIPMENT_NO_INVALID', message: '发货单号格式非法（4-32 位字母数字-_）' };
  }
  if (wh.length === 0) {
    return { code: 'E_WAREHOUSE_REQUIRED', message: '仓库编码不能为空' };
  }
  if (!/^[A-Za-z0-9_-]{2,16}$/.test(wh)) {
    return { code: 'E_WAREHOUSE_INVALID', message: '仓库编码格式非法（2-16 位字母数字-_）' };
  }
  return null;
}

/** 生成幂等键：同一发货单在同一会话内重复点击复用同一键。 */
export function buildIdempotencyKey(shipmentNo: string, nonce: string): string {
  return `shipping-pick:${shipmentNo}:${nonce}`;
}

export interface ShippingPickPageProps {
  api: ShippingPickApi;
  /** 幂等 nonce 生成器，默认使用时间戳+随机数，测试可注入。 */
  nonceFactory?: () => string;
}

export function ShippingPickPage(props: ShippingPickPageProps): JSX.Element {
  const { api, nonceFactory } = props;
  const [shipmentNo, setShipmentNo] = useState('');
  const [warehouseCode, setWarehouseCode] = useState('');
  const [preview, setPreview] = useState<ShippingPickPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [confirmResult, setConfirmResult] = useState<ShippingPickConfirmResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [nonce, setNonce] = useState<string>('');

  const makeNonce = useCallback((): string => {
    if (nonceFactory) return nonceFactory();
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, [nonceFactory]);

  const handlePreview = useCallback(async (): Promise<void> => {
    const invalid = validatePreviewInput(shipmentNo, warehouseCode);
    if (invalid) {
      setError(invalid);
      setPreview(null);
      return;
    }
    setLoading(true);
    setError(null);
    setConfirmResult(null);
    try {
      const data = await api.preview(shipmentNo.trim(), warehouseCode.trim());
      setPreview(data);
      setNonce(makeNonce());
    } catch (e) {
      const err = e as Partial<ShippingPickApiError>;
      setError({
        code: typeof err.code === 'string' ? err.code : 'E_PREVIEW_FAILED',
        message: typeof err.message === 'string' ? err.message : '拣配预览加载失败',
      });
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }, [api, shipmentNo, warehouseCode, makeNonce]);

  const handleConfirm = useCallback(async (): Promise<void> => {
    if (!preview) {
      setError({ code: 'E_NO_PREVIEW', message: '请先加载拣配预览' });
      return;
    }
    const key = buildIdempotencyKey(preview.shipmentNo, nonce || makeNonce());
    setConfirming(true);
    setError(null);
    try {
      const res = await api.confirm(preview.shipmentNo, key);
      setConfirmResult(res);
    } catch (e) {
      const err = e as Partial<ShippingPickApiError>;
      setError({
        code: typeof err.code === 'string' ? err.code : 'E_CONFIRM_FAILED',
        message: typeof err.message === 'string' ? err.message : '确认拣配失败',
      });
    } finally {
      setConfirming(false);
    }
  }, [api, preview, nonce, makeNonce]);

  useEffect(() => {
    // 页面挂载时不做自动请求，避免无参调用；仅清理状态。
    return () => {
      setPreview(null);
    };
  }, []);

  const summary = useMemo(() => {
    if (!preview) return null;
    return {
      lineCount: preview.lines.length,
      planned: preview.totalPlannedQty,
      picked: preview.totalPickedQty,
    };
  }, [preview]);

  return (
    <div className="page-shipping-pick" data-testid="page-shipping-pick">
      <header className="page-shipping-pick__header">
        <h1>发货拣配预览</h1>
      </header>

      <section className="page-shipping-pick__form">
        <label>
          发货单号
          <input
            data-testid="input-shipment-no"
            value={shipmentNo}
            onChange={(e) => setShipmentNo(e.target.value)}
            placeholder="如 SHIP20240101001"
          />
        </label>
        <label>
          仓库编码
          <input
            data-testid="input-warehouse-code"
            value={warehouseCode}
            onChange={(e) => setWarehouseCode(e.target.value)}
            placeholder="如 WH01"
          />
        </label>
        <button
          type="button"
          data-testid="btn-preview"
          disabled={loading}
          onClick={() => {
            void handlePreview();
          }}
        >
          {loading ? '加载中…' : '加载预览'}
        </button>
      </section>

      {error ? (
        <div className="page-shipping-pick__error" data-testid="error-banner" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {summary ? (
        <section className="page-shipping-pick__summary" data-testid="summary">
          共 {summary.lineCount} 行，应拣 {summary.planned}，已拣 {summary.picked}
        </section>
      ) : null}

      {preview ? (
        <table className="page-shipping-pick__table" data-testid="pick-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>名称</th>
              <th>库位</th>
              <th>应拣</th>
              <th>已拣</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {preview.lines.map((line) => (
              <tr key={line.lineId} data-testid={`pick-row-${line.lineId}`}>
                <td>{line.sku}</td>
                <td>{line.skuName}</td>
                <td>{line.locationCode}</td>
                <td>{line.plannedQty}</td>
                <td>{line.pickedQty}</td>
                <td>{statusLabel(line.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {preview ? (
        <section className="page-shipping-pick__actions">
          <button
            type="button"
            data-testid="btn-confirm"
            disabled={confirming}
            onClick={() => {
              void handleConfirm();
            }}
          >
            {confirming ? '提交中…' : '确认拣配'}
          </button>
        </section>
      ) : null}

      {confirmResult ? (
        <div className="page-shipping-pick__result" data-testid="confirm-result">
          发货单 {confirmResult.shipmentNo} 已确认
          {confirmResult.idempotentReplay ? '（幂等重放）' : ''}，时间 {confirmResult.confirmedAt}
        </div>
      ) : null}
    </div>
  );
}

export default ShippingPickPage;
