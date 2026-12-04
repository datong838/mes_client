import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface PurchaseLine {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  supplier: string;
  status: 'draft' | 'quoted' | 'adopted';
}

export interface PurchaseTableApi {
  listPurchaseLines(): Promise<PurchaseLine[]>;
  adoptSupplierQuotation(lineId: string, supplier: string): Promise<PurchaseLine>;
}

export type ApiError = { code: string; message: string };

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'string' &&
    typeof (value as { message?: unknown }).message === 'string'
  );
}

function toApiError(err: unknown): ApiError {
  if (isApiError(err)) return err;
  if (err instanceof Error) return { code: 'UNKNOWN_ERROR', message: err.message };
  return { code: 'UNKNOWN_ERROR', message: String(err) };
}

function validateAdoptInput(lineId: string, supplier: string): ApiError | null {
  if (!lineId || lineId.trim().length === 0) {
    return { code: 'INVALID_LINE_ID', message: '采购明细行 ID 不能为空' };
  }
  if (!supplier || supplier.trim().length === 0) {
    return { code: 'INVALID_SUPPLIER', message: '供应商不能为空' };
  }
  return null;
}

export interface PurchaseTableInteractionProps {
  api: PurchaseTableApi;
}

export function PurchaseTableInteraction({ api }: PurchaseTableInteractionProps): JSX.Element {
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [pendingLineId, setPendingLineId] = useState<string | null>(null);

  const loadLines = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listPurchaseLines();
      setLines(data);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadLines();
  }, [loadLines]);

  const handleAdopt = useCallback(
    async (line: PurchaseLine): Promise<void> => {
      const validation = validateAdoptInput(line.id, line.supplier);
      if (validation) {
        setError(validation);
        return;
      }
      if (pendingLineId === line.id) {
        setError({ code: 'DUPLICATE_SUBMIT', message: '该采购明细正在处理中，请勿重复提交' });
        return;
      }
      setPendingLineId(line.id);
      setError(null);
      try {
        const updated = await api.adoptSupplierQuotation(line.id, line.supplier);
        setLines((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      } catch (err) {
        setError(toApiError(err));
      } finally {
        setPendingLineId(null);
      }
    },
    [api, pendingLineId],
  );

  const totalAmount = useMemo(
    () => lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0),
    [lines],
  );

  return (
    <div className="purchase-table-interaction" data-testid="purchase-table-interaction">
      <header className="purchase-table-interaction__header">
        <h2>采购明细表</h2>
        <button type="button" onClick={() => void loadLines()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="purchase-table-interaction__error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="purchase-table-interaction__table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>名称</th>
            <th>数量</th>
            <th>单价</th>
            <th>供应商</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && !loading ? (
            <tr>
              <td colSpan={7} data-testid="empty-row">
                暂无采购明细
              </td>
            </tr>
          ) : null}
          {lines.map((line) => (
            <tr key={line.id} data-testid={`row-${line.id}`}>
              <td>{line.sku}</td>
              <td>{line.name}</td>
              <td>{line.quantity}</td>
              <td>{line.unitPrice.toFixed(2)}</td>
              <td>{line.supplier}</td>
              <td>{statusLabel(line.status)}</td>
              <td>
                <button
                  type="button"
                  disabled={pendingLineId === line.id || line.status === 'adopted'}
                  onClick={() => void handleAdopt(line)}
                >
                  {pendingLineId === line.id ? '采纳中…' : '采纳报价'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={6}>合计</td>
            <td data-testid="total-amount">{totalAmount.toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default PurchaseTableInteraction;
