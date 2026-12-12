import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.purchaseOrder — 采购单编制与签发页面（模块 TNET / 域 page）
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateDraft / validateIssue）
 *  - service: 业务规则（金额汇总、状态机、幂等键生成）
 *  - repo:    数据访问（通过类型化 HTTP 客户端调用真实 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type PurchaseOrderStatus = 'DRAFT' | 'ISSUED' | 'CANCELLED';

export interface PurchaseOrderLine {
  readonly lineId: string;
  readonly sku: string;
  readonly name: string;
  readonly quantity: number;
  readonly unitPrice: number;
}

export interface PurchaseOrder {
  readonly id: string;
  readonly code: string;
  readonly supplierId: string;
  readonly supplierName: string;
  readonly status: PurchaseOrderStatus;
  readonly currency: string;
  readonly lines: readonly PurchaseOrderLine[];
  readonly totalAmount: number;
  readonly remark?: string;
  readonly issuedAt?: string;
  readonly idempotencyKey?: string;
}

export interface PurchaseOrderDraftInput {
  readonly supplierId: string;
  readonly supplierName: string;
  readonly currency: string;
  readonly lines: readonly PurchaseOrderLine[];
  readonly remark?: string;
}

export interface IssueInput {
  readonly orderId: string;
  readonly idempotencyKey: string;
}

export interface ApiError {
  readonly code: string;
  readonly message: string;
}

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: ApiError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_SUPPLIER: 'PURCHASE_ORDER_INVALID_SUPPLIER',
  INVALID_CURRENCY: 'PURCHASE_ORDER_INVALID_CURRENCY',
  EMPTY_LINES: 'PURCHASE_ORDER_EMPTY_LINES',
  INVALID_LINE: 'PURCHASE_ORDER_INVALID_LINE',
  INVALID_ORDER_ID: 'PURCHASE_ORDER_INVALID_ORDER_ID',
  INVALID_IDEMPOTENCY_KEY: 'PURCHASE_ORDER_INVALID_IDEMPOTENCY_KEY',
  NOT_FOUND: 'PURCHASE_ORDER_NOT_FOUND',
  ILLEGAL_STATE: 'PURCHASE_ORDER_ILLEGAL_STATE',
  NETWORK: 'PURCHASE_ORDER_NETWORK_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

function fail(code: ErrorCode, message: string): Result<never> {
  return { ok: false, error: { code, message } };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function computeTotalAmount(lines: readonly PurchaseOrderLine[]): number {
  let total = 0;
  for (const line of lines) {
    total += line.quantity * line.unitPrice;
  }
  // 保留两位小数，避免浮点误差
  return Math.round(total * 100) / 100;
}

export function canIssue(order: Pick<PurchaseOrder, 'status'>): boolean {
  return order.status === 'DRAFT';
}

/** 幂等键：同一采购单在同一毫秒内重复提交也保持一致（由调用方传入稳定种子）。 */
export function buildIdempotencyKey(orderId: string, seed: string): string {
  return `po-issue:${orderId}:${seed}`;
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export function validateDraft(input: PurchaseOrderDraftInput): Result<PurchaseOrderDraftInput> {
  if (!input || typeof input !== 'object') {
    return fail(ErrorCodes.INVALID_SUPPLIER, '采购单草稿不能为空');
  }
  if (typeof input.supplierId !== 'string' || input.supplierId.trim().length === 0) {
    return fail(ErrorCodes.INVALID_SUPPLIER, '供应商 ID 不能为空');
  }
  if (typeof input.supplierName !== 'string' || input.supplierName.trim().length === 0) {
    return fail(ErrorCodes.INVALID_SUPPLIER, '供应商名称不能为空');
  }
  if (typeof input.currency !== 'string' || !/^[A-Z]{3}$/.test(input.currency)) {
    return fail(ErrorCodes.INVALID_CURRENCY, '币种必须为 3 位大写字母，如 CNY');
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    return fail(ErrorCodes.EMPTY_LINES, '采购单至少需要一行明细');
  }
  for (const line of input.lines) {
    if (
      !line ||
      typeof line.lineId !== 'string' ||
      line.lineId.trim().length === 0 ||
      typeof line.sku !== 'string' ||
      line.sku.trim().length === 0 ||
      typeof line.name !== 'string' ||
      line.name.trim().length === 0
    ) {
      return fail(ErrorCodes.INVALID_LINE, '明细行缺少 lineId / sku / name');
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      return fail(ErrorCodes.INVALID_LINE, `明细 ${line.lineId} 数量必须大于 0`);
    }
    if (!Number.isFinite(line.unitPrice) || line.unitPrice < 0) {
      return fail(ErrorCodes.INVALID_LINE, `明细 ${line.lineId} 单价不能为负`);
    }
  }
  return { ok: true, value: input };
}

export function validateIssue(input: IssueInput): Result<IssueInput> {
  if (!input || typeof input !== 'object') {
    return fail(ErrorCodes.INVALID_ORDER_ID, '签发参数不能为空');
  }
  if (typeof input.orderId !== 'string' || input.orderId.trim().length === 0) {
    return fail(ErrorCodes.INVALID_ORDER_ID, '采购单 ID 不能为空');
  }
  if (typeof input.idempotencyKey !== 'string' || input.idempotencyKey.trim().length < 8) {
    return fail(ErrorCodes.INVALID_IDEMPOTENCY_KEY, '幂等键长度至少 8 位');
  }
  return { ok: true, value: input };
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真实 API）
// ---------------------------------------------------------------------------

export interface PurchaseOrderRepo {
  list(): Promise<Result<readonly PurchaseOrder[]>>;
  createDraft(input: PurchaseOrderDraftInput): Promise<Result<PurchaseOrder>>;
  issue(input: IssueInput): Promise<Result<PurchaseOrder>>;
}

export function createPurchaseOrderRepo(http: HttpClient): PurchaseOrderRepo {
  return {
    async list() {
      try {
        const data = await http.get<readonly PurchaseOrder[]>('/api/purchase/orders');
        return { ok: true, value: data };
      } catch (err) {
        return fail(ErrorCodes.NETWORK, toMessage(err));
      }
    },
    async createDraft(input) {
      const checked = validateDraft(input);
      if (!checked.ok) return checked;
      try {
        const data = await http.post<PurchaseOrder>('/api/purchase/orders', checked.value);
        return { ok: true, value: data };
      } catch (err) {
        return fail(ErrorCodes.NETWORK, toMessage(err));
      }
    },
    async issue(input) {
      const checked = validateIssue(input);
      if (!checked.ok) return checked;
      try {
        const data = await http.post<PurchaseOrder>(
          `/api/purchase/orders/${encodeURIComponent(checked.value.orderId)}/issue`,
          { idempotencyKey: checked.value.idempotencyKey },
        );
        return { ok: true, value: data };
      } catch (err) {
        return fail(ErrorCodes.NETWORK, toMessage(err));
      }
    },
  };
}

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface PurchaseOrderPageProps {
  readonly http: HttpClient;
}

interface FormLine {
  lineId: string;
  sku: string;
  name: string;
  quantity: string;
  unitPrice: string;
}

const emptyLine = (index: number): FormLine => ({
  lineId: `L${index + 1}`,
  sku: '',
  name: '',
  quantity: '1',
  unitPrice: '0',
});

export function PurchaseOrderPage({ http }: PurchaseOrderPageProps): React.ReactElement {
  const repo = useMemo(() => createPurchaseOrderRepo(http), [http]);

  const [orders, setOrders] = useState<readonly PurchaseOrder[]>([]);
  const [supplierId, setSupplierId] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [currency, setCurrency] = useState('CNY');
  const [remark, setRemark] = useState('');
  const [lines, setLines] = useState<FormLine[]>([emptyLine(0)]);
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const res = await repo.list();
    if (res.ok) {
      setOrders(res.value);
    } else {
      setError(`${res.error.code}: ${res.error.message}`);
    }
  }, [repo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const totalAmount = useMemo(() => {
    const parsed: PurchaseOrderLine[] = lines.map((l) => ({
      lineId: l.lineId,
      sku: l.sku,
      name: l.name,
      quantity: Number(l.quantity),
      unitPrice: Number(l.unitPrice),
    }));
    return computeTotalAmount(parsed);
  }, [lines]);

  const updateLine = (index: number, patch: Partial<FormLine>): void => {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  };

  const handleAddLine = (): void => {
    setLines((prev) => [...prev, emptyLine(prev.length)]);
  };

  const handleRemoveLine = (index: number): void => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const handleCreateDraft = async (): Promise<void> => {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const input: PurchaseOrderDraftInput = {
        supplierId: supplierId.trim(),
        supplierName: supplierName.trim(),
        currency: currency.trim().toUpperCase(),
        remark: remark.trim() === '' ? undefined : remark.trim(),
        lines: lines.map((l) => ({
          lineId: l.lineId.trim(),
          sku: l.sku.trim(),
          name: l.name.trim(),
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
        })),
      };
      const res = await repo.createDraft(input);
      if (res.ok) {
        setMessage(`草稿已创建：${res.value.code}`);
        setLines([emptyLine(0)]);
        setRemark('');
        await refresh();
      } else {
        setError(`${res.error.code}: ${res.error.message}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleIssue = async (order: PurchaseOrder): Promise<void> => {
    setError('');
    setMessage('');
    if (!canIssue(order)) {
      setError(`${ErrorCodes.ILLEGAL_STATE}: 仅草稿状态可签发`);
      return;
    }
    setBusy(true);
    try {
      const res = await repo.issue({
        orderId: order.id,
        idempotencyKey: buildIdempotencyKey(order.id, order.code),
      });
      if (res.ok) {
        setMessage(`采购单已签发：${res.value.code}`);
        await refresh();
      } else {
        setError(`${res.error.code}: ${res.error.message}`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-purchase-order" data-testid="page-purchase-order">
      <header className="page-header">
        <h1>采购单编制与签发</h1>
      </header>

      {error !== '' && (
        <div className="alert alert-error" role="alert" data-testid="po-error">
          {error}
        </div>
      )}
      {message !== '' && (
        <div className="alert alert-success" role="status" data-testid="po-message">
          {message}
        </div>
      )}

      <section className="po-editor" aria-label="采购单编制">
        <div className="field">
          <label htmlFor="po-supplier-id">供应商 ID</label>
          <input
            id="po-supplier-id"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            placeholder="SUP-0001"
          />
        </div>
        <div className="field">
          <label htmlFor="po-supplier-name">供应商名称</label>
          <input
            id="po-supplier-name"
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            placeholder="填写供应商名称"
          />
        </div>
        <div className="field">
          <label htmlFor="po-currency">币种</label>
          <input
            id="po-currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            maxLength={3}
          />
        </div>
        <div className="field">
          <label htmlFor="po-remark">备注</label>
          <input id="po-remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
        </div>

        <table className="po-lines">
          <thead>
            <tr>
              <th>行号</th>
              <th>SKU</th>
              <th>名称</th>
              <th>数量</th>
              <th>单价</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={line.lineId}>
                <td>{line.lineId}</td>
                <td>
                  <input
                    aria-label={`sku-${index}`}
                    value={line.sku}
                    onChange={(e) => updateLine(index, { sku: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    aria-label={`name-${index}`}
                    value={line.name}
                    onChange={(e) => updateLine(index, { name: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    aria-label={`quantity-${index}`}
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) => updateLine(index, { quantity: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    aria-label={`unitPrice-${index}`}
                    type="number"
                    min={0}
                    value={line.unitPrice}
                    onChange={(e) => updateLine(index, { unitPrice: e.target.value })}
                  />
                </td>
                <td>
                  <button type="button" onClick={() => handleRemoveLine(index)}>
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="po-actions">
          <button type="button" onClick={handleAddLine}>
            新增明细
          </button>
          <span className="po-total" data-testid="po-total">
            合计：{totalAmount.toFixed(2)} {currency}
          </span>
          <button type="button" disabled={busy} onClick={() => void handleCreateDraft()}>
            保存草稿
          </button>
        </div>
      </section>

      <section className="po-list" aria-label="采购单列表">
        <h2>采购单列表</h2>
        <table>
          <thead>
            <tr>
              <th>单号</th>
              <th>供应商</th>
              <th>状态</th>
              <th>金额</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} data-testid={`po-row-${order.id}`}>
                <td>{order.code}</td>
                <td>{order.supplierName}</td>
                <td>{statusLabel(order.status)}</td>
                <td>
                  {order.totalAmount.toFixed(2)} {order.currency}
                </td>
                <td>
                  <button
                    type="button"
                    disabled={busy || !canIssue(order)}
                    onClick={() => void handleIssue(order)}
                  >
                    签发
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default PurchaseOrderPage;
