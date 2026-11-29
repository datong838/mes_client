import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ShipmentLine {
  sku: string;
  name: string;
  plannedQty: number;
  shippedQty: number;
}

export interface ShipmentNotice {
  id: string;
  noticeNo: string;
  orderNo: string;
  customerName: string;
  status: 'DRAFT' | 'CONFIRMED' | 'SHIPPED' | 'CANCELLED';
  createdAt: string;
  lines: ShipmentLine[];
}

export interface ShippingApi {
  listNotices(): Promise<ShipmentNotice[]>;
  confirmShipment(noticeId: string, lines: Array<{ sku: string; shippedQty: number }>): Promise<ShipmentNotice>;
}

export interface ShippingPageProps {
  api: ShippingApi;
  onNavigate?: (path: string) => void;
}

export type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; notices: ShipmentNotice[] };

export const SHIPPING_ERROR_CODES = {
  INVALID_NOTICE_ID: 'SHIPPING_INVALID_NOTICE_ID',
  INVALID_QTY: 'SHIPPING_INVALID_QTY',
  EMPTY_LINES: 'SHIPPING_EMPTY_LINES',
  DUPLICATE_SUBMIT: 'SHIPPING_DUPLICATE_SUBMIT',
  LOAD_FAILED: 'SHIPPING_LOAD_FAILED',
  SUBMIT_FAILED: 'SHIPPING_SUBMIT_FAILED',
} as const;

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validateNoticeId(noticeId: unknown): ValidationResult {
  if (typeof noticeId !== 'string' || noticeId.trim().length === 0) {
    return { ok: false, code: SHIPPING_ERROR_CODES.INVALID_NOTICE_ID, message: '发货通知单号不能为空' };
  }
  return { ok: true };
}

export function validateShipmentLines(
  lines: Array<{ sku: string; shippedQty: number }>,
): ValidationResult {
  if (!Array.isArray(lines) || lines.length === 0) {
    return { ok: false, code: SHIPPING_ERROR_CODES.EMPTY_LINES, message: '至少需要一条出库明细' };
  }
  for (const line of lines) {
    if (typeof line.sku !== 'string' || line.sku.trim().length === 0) {
      return { ok: false, code: SHIPPING_ERROR_CODES.INVALID_QTY, message: '明细 SKU 不能为空' };
    }
    if (typeof line.shippedQty !== 'number' || !Number.isFinite(line.shippedQty) || line.shippedQty <= 0) {
      return { ok: false, code: SHIPPING_ERROR_CODES.INVALID_QTY, message: '出库数量必须为正数' };
    }
  }
  return { ok: true };
}

export function buildShipmentPayload(
  notice: ShipmentNotice,
  shippedQtyBySku: Record<string, number>,
): Array<{ sku: string; shippedQty: number }> {
  return notice.lines.map((line) => ({
    sku: line.sku,
    shippedQty: shippedQtyBySku[line.sku] ?? line.plannedQty,
  }));
}

export function ShippingPage({ api, onNavigate }: ShippingPageProps): JSX.Element {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [qtyDraft, setQtyDraft] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedIds, setSubmittedIds] = useState<Record<string, true>>({});

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const notices = await api.listNotices();
      setState({ kind: 'ready', notices });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载发货通知失败';
      setState({ kind: 'error', code: SHIPPING_ERROR_CODES.LOAD_FAILED, message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const notices = state.kind === 'ready' ? state.notices : [];
  const selected = useMemo(
    () => notices.find((n) => n.id === selectedId) ?? null,
    [notices, selectedId],
  );

  const handleSelect = useCallback((notice: ShipmentNotice) => {
    setSelectedId(notice.id);
    setSubmitError(null);
    const draft: Record<string, number> = {};
    for (const line of notice.lines) {
      draft[line.sku] = line.plannedQty;
    }
    setQtyDraft(draft);
  }, []);

  const handleQtyChange = useCallback((sku: string, raw: string) => {
    const parsed = Number(raw);
    setQtyDraft((prev) => ({ ...prev, [sku]: Number.isFinite(parsed) ? parsed : 0 }));
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!selected) {
      setSubmitError(SHIPPING_ERROR_CODES.INVALID_NOTICE_ID);
      return;
    }
    const idCheck = validateNoticeId(selected.id);
    if (!idCheck.ok) {
      setSubmitError(idCheck.code ?? SHIPPING_ERROR_CODES.INVALID_NOTICE_ID);
      return;
    }
    if (submittedIds[selected.id] || submitting) {
      setSubmitError(SHIPPING_ERROR_CODES.DUPLICATE_SUBMIT);
      return;
    }
    const payload = buildShipmentPayload(selected, qtyDraft);
    const lineCheck = validateShipmentLines(payload);
    if (!lineCheck.ok) {
      setSubmitError(lineCheck.code ?? SHIPPING_ERROR_CODES.INVALID_QTY);
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const updated = await api.confirmShipment(selected.id, payload);
      setSubmittedIds((prev) => ({ ...prev, [selected.id]: true }));
      setState((prev) => {
        if (prev.kind !== 'ready') return prev;
        return {
          kind: 'ready',
          notices: prev.notices.map((n) => (n.id === updated.id ? updated : n)),
        };
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '确认出库失败';
      setSubmitError(`${SHIPPING_ERROR_CODES.SUBMIT_FAILED}: ${message}`);
    } finally {
      setSubmitting(false);
    }
  }, [api, qtyDraft, selected, submittedIds, submitting]);

  return (
    <div className="shipping-page" data-testid="shipping-page">
      <header className="shipping-page__header">
        <h1>发货通知与实际出库</h1>
        <button type="button" onClick={() => void load()} data-testid="shipping-reload">
          刷新
        </button>
      </header>

      {state.kind === 'loading' && <p data-testid="shipping-loading">加载中…</p>}
      {state.kind === 'error' && (
        <p className="shipping-page__error" data-testid="shipping-load-error">
          {state.code}: {state.message}
        </p>
      )}

      {state.kind === 'ready' && (
        <div className="shipping-page__body">
          <ul className="shipping-page__list" data-testid="shipping-notice-list">
            {notices.map((notice) => (
              <li key={notice.id}>
                <button
                  type="button"
                  className={notice.id === selectedId ? 'is-active' : ''}
                  onClick={() => handleSelect(notice)}
                  data-testid={`shipping-notice-${notice.id}`}
                >
                  {notice.noticeNo} / {notice.orderNo} / {notice.customerName} / {notice.status}
                </button>
              </li>
            ))}
            {notices.length === 0 && <li data-testid="shipping-empty">暂无发货通知</li>}
          </ul>

          {selected && (
            <section className="shipping-page__detail" data-testid="shipping-detail">
              <h2>{selected.noticeNo}</h2>
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>品名</th>
                    <th>计划数量</th>
                    <th>已出库</th>
                    <th>本次出库</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.lines.map((line) => (
                    <tr key={line.sku}>
                      <td>{line.sku}</td>
                      <td>{line.name}</td>
                      <td>{line.plannedQty}</td>
                      <td>{line.shippedQty}</td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          value={qtyDraft[line.sku] ?? line.plannedQty}
                          onChange={(e) => handleQtyChange(line.sku, e.target.value)}
                          data-testid={`shipping-qty-${line.sku}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button
                type="button"
                disabled={submitting || Boolean(submittedIds[selected.id])}
                onClick={() => void handleConfirm()}
                data-testid="shipping-confirm"
              >
                {submitting ? '提交中…' : '确认出库'}
              </button>
              {submitError && (
                <p className="shipping-page__error" data-testid="shipping-submit-error">
                  {submitError}
                </p>
              )}
            </section>
          )}
        </div>
      )}

      {onNavigate && (
        <footer className="shipping-page__footer">
          <button type="button" onClick={() => onNavigate('/d/shipping')} data-testid="shipping-self-link">
            当前页
          </button>
        </footer>
      )}
    </div>
  );
}

export default ShippingPage;
