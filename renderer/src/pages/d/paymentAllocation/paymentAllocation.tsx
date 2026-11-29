import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.paymentAllocation — 收款按单据核销页面
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell：desktop shell main/preload 提供 window 桥
 *  - T-F1-workbench-home：工作台首页框架
 *  - T-payment.allocate：服务端核销 handler（POST /api/payment/allocate）
 */

export interface PaymentDocument {
  id: string;
  docNo: string;
  customerName: string;
  currency: string;
  totalAmount: number;
  allocatedAmount: number;
  status: 'OPEN' | 'PARTIAL' | 'CLOSED';
}

export interface AllocationLine {
  documentId: string;
  amount: number;
}

export interface AllocateRequest {
  receiptId: string;
  lines: AllocationLine[];
}

export interface AllocateResponse {
  receiptId: string;
  allocatedTotal: number;
  documents: PaymentDocument[];
}

export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export type PageErrorCode =
  | 'INVALID_RECEIPT_ID'
  | 'NO_LINES'
  | 'INVALID_AMOUNT'
  | 'AMOUNT_EXCEEDS_REMAINING'
  | 'DUPLICATE_SUBMIT'
  | 'API_ERROR';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

export interface PaymentAllocationPageProps {
  apiClient: ApiClient;
  receiptId: string;
}

const DOCUMENTS_PATH = '/api/payment/documents';
const ALLOCATE_PATH = '/api/payment/allocate';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function remainingOf(doc: PaymentDocument): number {
  return round2(doc.totalAmount - doc.allocatedAmount);
}

/** 输入校验：返回错误或 null */
export function validateAllocation(
  receiptId: string,
  lines: AllocationLine[],
  documents: PaymentDocument[],
): PageError | null {
  if (!receiptId || receiptId.trim().length === 0) {
    return { code: 'INVALID_RECEIPT_ID', message: '收款单号不能为空' };
  }
  if (!Array.isArray(lines) || lines.length === 0) {
    return { code: 'NO_LINES', message: '至少需要一条核销明细' };
  }
  const byId = new Map(documents.map((d) => [d.id, d]));
  for (const line of lines) {
    if (!Number.isFinite(line.amount) || line.amount <= 0) {
      return { code: 'INVALID_AMOUNT', message: `核销金额非法: ${String(line.amount)}` };
    }
    const doc = byId.get(line.documentId);
    if (!doc) {
      return { code: 'INVALID_AMOUNT', message: `单据不存在: ${line.documentId}` };
    }
    if (round2(line.amount) > remainingOf(doc)) {
      return {
        code: 'AMOUNT_EXCEEDS_REMAINING',
        message: `单据 ${doc.docNo} 核销金额超过未核销余额`,
      };
    }
  }
  return null;
}

/** 幂等键：同一收款单 + 相同明细视为重复提交 */
export function buildIdempotencyKey(receiptId: string, lines: AllocationLine[]): string {
  const normalized = [...lines]
    .map((l) => `${l.documentId}:${round2(l.amount).toFixed(2)}`)
    .sort()
    .join('|');
  return `${receiptId}::${normalized}`;
}

export function PaymentAllocationPage(props: PaymentAllocationPageProps): JSX.Element {
  const { apiClient, receiptId } = props;
  const [documents, setDocuments] = useState<PaymentDocument[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [error, setError] = useState<PageError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedKeys, setSubmittedKeys] = useState<Set<string>>(() => new Set());
  const [lastResult, setLastResult] = useState<AllocateResponse | null>(null);

  const loadDocuments = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{ documents: PaymentDocument[] }>(DOCUMENTS_PATH);
      setDocuments(res.documents);
    } catch (e) {
      setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '加载单据失败' });
    } finally {
      setLoading(false);
    }
  }, [apiClient]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const lines = useMemo<AllocationLine[]>(() => {
    const out: AllocationLine[] = [];
    for (const doc of documents) {
      const raw = amounts[doc.id];
      if (raw === undefined || raw.trim() === '') continue;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) continue;
      out.push({ documentId: doc.id, amount: round2(parsed) });
    }
    return out;
  }, [amounts, documents]);

  const totalAllocated = useMemo(
    () => round2(lines.reduce((sum, l) => sum + l.amount, 0)),
    [lines],
  );

  const onAmountChange = useCallback((docId: string, value: string): void => {
    setAmounts((prev) => ({ ...prev, [docId]: value }));
  }, []);

  const onSubmit = useCallback(async (): Promise<void> => {
    const validation = validateAllocation(receiptId, lines, documents);
    if (validation) {
      setError(validation);
      return;
    }
    const key = buildIdempotencyKey(receiptId, lines);
    if (submittedKeys.has(key)) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '相同核销明细已提交，请勿重复提交' });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const body: AllocateRequest = { receiptId, lines };
      const res = await apiClient.post<AllocateResponse>(ALLOCATE_PATH, body);
      setSubmittedKeys((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
      setLastResult(res);
      setDocuments(res.documents);
      setAmounts({});
    } catch (e) {
      setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '核销提交失败' });
    } finally {
      setSubmitting(false);
    }
  }, [apiClient, documents, lines, receiptId, submittedKeys]);

  return (
    <div className="payment-allocation-page" data-testid="payment-allocation-page">
      <header className="page-header">
        <h1>收款核销</h1>
        <span className="receipt-id" data-testid="receipt-id">
          收款单：{receiptId}
        </span>
      </header>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? <div data-testid="loading">加载中…</div> : null}

      <table className="documents-table">
        <thead>
          <tr>
            <th>单据号</th>
            <th>客户</th>
            <th>币种</th>
            <th>总额</th>
            <th>已核销</th>
            <th>未核销</th>
            <th>本次核销</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc) => (
            <tr key={doc.id} data-testid={`doc-row-${doc.id}`}>
              <td>{doc.docNo}</td>
              <td>{doc.customerName}</td>
              <td>{doc.currency}</td>
              <td>{doc.totalAmount.toFixed(2)}</td>
              <td>{doc.allocatedAmount.toFixed(2)}</td>
              <td>{remainingOf(doc).toFixed(2)}</td>
              <td>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amounts[doc.id] ?? ''}
                  onChange={(e) => onAmountChange(doc.id, e.target.value)}
                  data-testid={`amount-input-${doc.id}`}
                  disabled={doc.status === 'CLOSED'}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="page-footer">
        <span data-testid="total-allocated">本次核销合计：{totalAllocated.toFixed(2)}</span>
        <button
          type="button"
          onClick={() => void onSubmit()}
          disabled={submitting}
          data-testid="submit-button"
        >
          {submitting ? '提交中…' : '提交核销'}
        </button>
      </footer>

      {lastResult ? (
        <div className="result-banner" data-testid="result-banner">
          核销成功：合计 {lastResult.allocatedTotal.toFixed(2)}
        </div>
      ) : null}
    </div>
  );
}

export default PaymentAllocationPage;
