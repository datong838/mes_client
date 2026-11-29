import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SubcontractCostHandoffItem {
  id: string;
  subcontractNo: string;
  supplierName: string;
  processName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  handoffStatus: 'pending' | 'handed' | 'verified';
  handoffAt: string | null;
}

export interface SubcontractCostHandoffSummary {
  totalAmount: number;
  pendingCount: number;
  handedCount: number;
  verifiedCount: number;
}

export interface SubcontractCostHandoffResponse {
  items: SubcontractCostHandoffItem[];
  summary: SubcontractCostHandoffSummary;
}

export interface SubcontractCostHandoffQuery {
  keyword?: string;
  status?: 'pending' | 'handed' | 'verified' | 'all';
  page?: number;
  pageSize?: number;
}

export interface SubcontractCostHandoffApi {
  list(query: SubcontractCostHandoffQuery): Promise<SubcontractCostHandoffResponse>;
  handoff(id: string, idempotencyKey: string): Promise<SubcontractCostHandoffItem>;
  verify(id: string, idempotencyKey: string): Promise<SubcontractCostHandoffItem>;
}

export type ApiErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export class SubcontractCostHandoffError extends Error {
  public readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'SubcontractCostHandoffError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<SubcontractCostHandoffItem['handoffStatus'], string> = {
  pending: '待交接',
  handed: '已交接',
  verified: '已核对',
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateQuery(query: SubcontractCostHandoffQuery): SubcontractCostHandoffQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new SubcontractCostHandoffError('INVALID_ARGUMENT', 'page 必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new SubcontractCostHandoffError('INVALID_ARGUMENT', 'pageSize 必须为 1-200 的整数');
  }
  const status = query.status ?? 'all';
  if (!['pending', 'handed', 'verified', 'all'].includes(status)) {
    throw new SubcontractCostHandoffError('INVALID_ARGUMENT', 'status 取值非法');
  }
  const keyword = query.keyword?.trim();
  return { keyword: keyword && keyword.length > 0 ? keyword : undefined, status, page, pageSize };
}

export function validateActionId(id: string): string {
  if (!isNonEmptyString(id)) {
    throw new SubcontractCostHandoffError('INVALID_ARGUMENT', 'id 不能为空');
  }
  return id.trim();
}

export function validateIdempotencyKey(key: string): string {
  if (!isNonEmptyString(key)) {
    throw new SubcontractCostHandoffError('INVALID_ARGUMENT', 'idempotencyKey 不能为空');
  }
  return key.trim();
}

export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) {
    return '0.00';
  }
  return value.toFixed(2);
}

export interface SubcontractCostHandoffPageProps {
  api: SubcontractCostHandoffApi;
  initialQuery?: SubcontractCostHandoffQuery;
}

export function SubcontractCostHandoffPage(props: SubcontractCostHandoffPageProps): JSX.Element {
  const { api, initialQuery } = props;
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [status, setStatus] = useState<NonNullable<SubcontractCostHandoffQuery['status']>>(
    initialQuery?.status ?? 'all',
  );
  const [data, setData] = useState<SubcontractCostHandoffResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, status, page: 1, pageSize: 50 });
      const result = await api.list(query);
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = useCallback(
    async (id: string, action: 'handoff' | 'verify') => {
      setActionError(null);
      setBusyId(id);
      try {
        const safeId = validateActionId(id);
        const idempotencyKey = validateIdempotencyKey(`${action}:${safeId}`);
        if (action === 'handoff') {
          await api.handoff(safeId, idempotencyKey);
        } else {
          await api.verify(safeId, idempotencyKey);
        }
        await load();
      } catch (err) {
        const message = err instanceof Error ? err.message : '操作失败';
        setActionError(message);
      } finally {
        setBusyId(null);
      }
    },
    [api, load],
  );

  const summary = data?.summary;
  const items = useMemo(() => data?.items ?? [], [data]);

  return (
    <div className="subcontract-cost-handoff-page" data-testid="subcontract-cost-handoff-page">
      <header className="page-header">
        <h1>加工费用交接与核对</h1>
        <p className="page-subtitle">外协加工费用交接、核对与状态跟踪</p>
      </header>

      <section className="summary-bar" data-testid="summary-bar">
        <div className="summary-item">
          <span className="summary-label">总金额</span>
          <span className="summary-value" data-testid="summary-total">
            {formatAmount(summary?.totalAmount ?? 0)}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">待交接</span>
          <span className="summary-value" data-testid="summary-pending">
            {summary?.pendingCount ?? 0}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">已交接</span>
          <span className="summary-value" data-testid="summary-handed">
            {summary?.handedCount ?? 0}
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">已核对</span>
          <span className="summary-value" data-testid="summary-verified">
            {summary?.verifiedCount ?? 0}
          </span>
        </div>
      </section>

      <section className="filter-bar">
        <input
          className="filter-input"
          data-testid="filter-keyword"
          placeholder="搜索外协单号 / 供应商 / 工序"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          className="filter-select"
          data-testid="filter-status"
          value={status}
          onChange={(e) =>
            setStatus(e.target.value as NonNullable<SubcontractCostHandoffQuery['status']>)
          }
        >
          <option value="all">全部状态</option>
          <option value="pending">待交接</option>
          <option value="handed">已交接</option>
          <option value="verified">已核对</option>
        </select>
        <button className="btn-primary" data-testid="btn-refresh" onClick={() => void load()}>
          刷新
        </button>
      </section>

      {error ? (
        <div className="error-banner" data-testid="error-banner" role="alert">
          {error}
        </div>
      ) : null}
      {actionError ? (
        <div className="error-banner" data-testid="action-error-banner" role="alert">
          {actionError}
        </div>
      ) : null}

      <section className="table-wrapper">
        {loading ? (
          <div className="loading" data-testid="loading">
            加载中…
          </div>
        ) : (
          <table className="data-table" data-testid="handoff-table">
            <thead>
              <tr>
                <th>外协单号</th>
                <th>供应商</th>
                <th>工序</th>
                <th>数量</th>
                <th>单价</th>
                <th>金额</th>
                <th>状态</th>
                <th>交接时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty-cell" data-testid="empty-row">
                    暂无数据
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} data-testid={`row-${item.id}`}>
                    <td>{item.subcontractNo}</td>
                    <td>{item.supplierName}</td>
                    <td>{item.processName}</td>
                    <td>{item.quantity}</td>
                    <td>{formatAmount(item.unitPrice)}</td>
                    <td>{formatAmount(item.amount)}</td>
                    <td>
                      <span className={`status-tag status-${item.handoffStatus}`}>
                        {STATUS_LABEL[item.handoffStatus]}
                      </span>
                    </td>
                    <td>{item.handoffAt ?? '-'}</td>
                    <td className="action-cell">
                      {item.handoffStatus === 'pending' ? (
                        <button
                          className="btn-action"
                          data-testid={`btn-handoff-${item.id}`}
                          disabled={busyId === item.id}
                          onClick={() => void runAction(item.id, 'handoff')}
                        >
                          交接
                        </button>
                      ) : null}
                      {item.handoffStatus === 'handed' ? (
                        <button
                          className="btn-action"
                          data-testid={`btn-verify-${item.id}`}
                          disabled={busyId === item.id}
                          onClick={() => void runAction(item.id, 'verify')}
                        >
                          核对
                        </button>
                      ) : null}
                      {item.handoffStatus === 'verified' ? (
                        <span className="done-text">已完成</span>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default SubcontractCostHandoffPage;
