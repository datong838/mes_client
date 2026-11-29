import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  invoiceCode: string;
  amount: number;
  currency: string;
  status: 'issued' | 'voided' | 'pending';
  issuedAt: string;
  voidedAt?: string | null;
  voidReason?: string | null;
  customerName: string;
}

export interface InvoiceHistoryQuery {
  keyword?: string;
  status?: InvoiceRecord['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface InvoiceHistoryPage {
  items: InvoiceRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface InvoiceHistoryApi {
  list(query: InvoiceHistoryQuery): Promise<InvoiceHistoryPage>;
  voidInvoice(id: string, reason: string): Promise<InvoiceRecord>;
}

export type InvoiceHistoryErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_VOID_INPUT'
  | 'NETWORK_ERROR';

export class InvoiceHistoryError extends Error {
  readonly code: InvoiceHistoryErrorCode;
  constructor(code: InvoiceHistoryErrorCode, message: string) {
    super(message);
    this.name = 'InvoiceHistoryError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<InvoiceRecord['status'], string> = {
  issued: '已开具',
  voided: '已作废',
  pending: '待处理',
};

const DEFAULT_PAGE_SIZE = 10;

function validateQuery(query: InvoiceHistoryQuery): InvoiceHistoryQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new InvoiceHistoryError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new InvoiceHistoryError('INVALID_QUERY', 'pageSize 必须为 1..100 的整数');
  }
  const status = query.status ?? 'all';
  if (!['all', 'issued', 'voided', 'pending'].includes(status)) {
    throw new InvoiceHistoryError('INVALID_QUERY', 'status 非法');
  }
  const keyword = (query.keyword ?? '').trim();
  return { keyword, status, page, pageSize };
}

function validateVoidInput(id: string, reason: string): { id: string; reason: string } {
  const trimmedId = (id ?? '').trim();
  const trimmedReason = (reason ?? '').trim();
  if (!trimmedId) {
    throw new InvoiceHistoryError('INVALID_VOID_INPUT', '发票 ID 不能为空');
  }
  if (trimmedReason.length < 2 || trimmedReason.length > 200) {
    throw new InvoiceHistoryError('INVALID_VOID_INPUT', '作废原因长度需为 2..200');
  }
  return { id: trimmedId, reason: trimmedReason };
}

function formatAmount(amount: number, currency: string): string {
  const fixed = Number.isFinite(amount) ? amount.toFixed(2) : '0.00';
  return `${currency} ${fixed}`;
}

export interface InvoiceHistoryProps {
  api: InvoiceHistoryApi;
}

export function InvoiceHistory({ api }: InvoiceHistoryProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<InvoiceRecord['status'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<InvoiceHistoryPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<InvoiceRecord | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, status, page, pageSize: DEFAULT_PAGE_SIZE });
      const result = await api.list(query);
      setData(result);
    } catch (e) {
      if (e instanceof InvoiceHistoryError) {
        setError(`${e.code}: ${e.message}`);
      } else {
        setError(`NETWORK_ERROR: ${(e as Error).message}`);
      }
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const openVoid = (record: InvoiceRecord): void => {
    setVoidTarget(record);
    setVoidReason('');
    setNotice(null);
  };

  const closeVoid = (): void => {
    setVoidTarget(null);
    setVoidReason('');
  };

  const submitVoid = async (): Promise<void> => {
    if (!voidTarget || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const input = validateVoidInput(voidTarget.id, voidReason);
      const updated = await api.voidInvoice(input.id, input.reason);
      setNotice(`发票 ${updated.invoiceNo} 已作废`);
      closeVoid();
      await load();
    } catch (e) {
      if (e instanceof InvoiceHistoryError) {
        setError(`${e.code}: ${e.message}`);
      } else {
        setError(`NETWORK_ERROR: ${(e as Error).message}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="invoice-history-page" data-testid="invoice-history-page">
      <header className="invoice-history-header">
        <h1>发票记录与后续处理</h1>
      </header>

      <section className="invoice-history-filters">
        <input
          aria-label="关键字"
          placeholder="发票号 / 客户"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as InvoiceRecord['status'] | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部</option>
          <option value="issued">已开具</option>
          <option value="voided">已作废</option>
          <option value="pending">待处理</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          查询
        </button>
      </section>

      {error ? (
        <div className="invoice-history-error" role="alert" data-testid="invoice-history-error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="invoice-history-notice" data-testid="invoice-history-notice">
          {notice}
        </div>
      ) : null}

      <table className="invoice-history-table">
        <thead>
          <tr>
            <th>发票号</th>
            <th>客户</th>
            <th>金额</th>
            <th>状态</th>
            <th>开具时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={6}>加载中…</td>
            </tr>
          ) : data && data.items.length > 0 ? (
            data.items.map((record) => (
              <tr key={record.id} data-testid={`invoice-row-${record.id}`}>
                <td>{record.invoiceNo}</td>
                <td>{record.customerName}</td>
                <td>{formatAmount(record.amount, record.currency)}</td>
                <td>{STATUS_LABEL[record.status]}</td>
                <td>{record.issuedAt}</td>
                <td>
                  <button
                    type="button"
                    disabled={record.status === 'voided'}
                    onClick={() => openVoid(record)}
                  >
                    作废
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6}>暂无发票记录</td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="invoice-history-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>

      {voidTarget ? (
        <div className="invoice-void-dialog" role="dialog" aria-label="作废发票">
          <h2>作废发票 {voidTarget.invoiceNo}</h2>
          <textarea
            aria-label="作废原因"
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            placeholder="请输入作废原因（2-200 字）"
          />
          <div className="invoice-void-actions">
            <button type="button" onClick={() => void submitVoid()} disabled={submitting}>
              确认作废
            </button>
            <button type="button" onClick={closeVoid} disabled={submitting}>
              取消
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default InvoiceHistory;
