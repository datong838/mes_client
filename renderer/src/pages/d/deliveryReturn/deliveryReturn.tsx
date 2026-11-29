import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface DeliveryReturnRecord {
  id: string;
  shipmentNo: string;
  customerName: string;
  returnReason: string;
  quantity: number;
  status: 'PENDING' | 'PROCESSING' | 'CLOSED';
  createdAt: string;
  followUpNote: string;
}

export interface DeliveryReturnPageQuery {
  keyword?: string;
  status?: DeliveryReturnRecord['status'] | 'ALL';
  page: number;
  pageSize: number;
}

export interface DeliveryReturnPageResult {
  items: DeliveryReturnRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DeliveryReturnApiClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

export const DELIVERY_RETURN_API = {
  page: '/api/tnet/page/deliveryReturn/page',
  followUp: '/api/tnet/page/deliveryReturn/followUp',
} as const;

export type DeliveryReturnErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_FOLLOW_UP'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export class DeliveryReturnError extends Error {
  public readonly code: DeliveryReturnErrorCode;
  constructor(code: DeliveryReturnErrorCode, message: string) {
    super(message);
    this.name = 'DeliveryReturnError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<DeliveryReturnRecord['status'], string> = {
  PENDING: '待跟进',
  PROCESSING: '跟进中',
  CLOSED: '已关闭',
};

const STATUS_OPTIONS: Array<{ value: DeliveryReturnPageQuery['status']; label: string }> = [
  { value: 'ALL', label: '全部' },
  { value: 'PENDING', label: '待跟进' },
  { value: 'PROCESSING', label: '跟进中' },
  { value: 'CLOSED', label: '已关闭' },
];

export function validatePageQuery(input: Partial<DeliveryReturnPageQuery>): DeliveryReturnPageQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new DeliveryReturnError('INVALID_QUERY', 'page 必须为大于 0 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new DeliveryReturnError('INVALID_QUERY', 'pageSize 必须在 1-200 之间');
  }
  const status = input.status ?? 'ALL';
  if (!STATUS_OPTIONS.some((o) => o.value === status)) {
    throw new DeliveryReturnError('INVALID_QUERY', 'status 取值非法');
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 100) {
    throw new DeliveryReturnError('INVALID_QUERY', 'keyword 长度不能超过 100');
  }
  return { keyword, status, page, pageSize };
}

export function validateFollowUp(input: { id: string; note: string }): { id: string; note: string } {
  const id = (input.id ?? '').trim();
  const note = (input.note ?? '').trim();
  if (!id) {
    throw new DeliveryReturnError('INVALID_FOLLOW_UP', '退回单 id 不能为空');
  }
  if (note.length < 2 || note.length > 500) {
    throw new DeliveryReturnError('INVALID_FOLLOW_UP', '跟进备注长度需在 2-500 之间');
  }
  return { id, note };
}

export async function fetchDeliveryReturnPage(
  client: DeliveryReturnApiClient,
  query: Partial<DeliveryReturnPageQuery>,
): Promise<DeliveryReturnPageResult> {
  const valid = validatePageQuery(query);
  try {
    const result = await client.get<DeliveryReturnPageResult>(DELIVERY_RETURN_API.page, {
      keyword: valid.keyword,
      status: valid.status === 'ALL' ? undefined : valid.status,
      page: valid.page,
      pageSize: valid.pageSize,
    });
    return {
      items: Array.isArray(result.items) ? result.items : [],
      total: typeof result.total === 'number' ? result.total : 0,
      page: valid.page,
      pageSize: valid.pageSize,
    };
  } catch (err) {
    if (err instanceof DeliveryReturnError) throw err;
    throw new DeliveryReturnError('NETWORK_ERROR', `加载客户退回列表失败: ${(err as Error).message}`);
  }
}

export async function submitFollowUp(
  client: DeliveryReturnApiClient,
  input: { id: string; note: string },
  submittedIds: Set<string>,
): Promise<{ id: string; note: string }> {
  const valid = validateFollowUp(input);
  if (submittedIds.has(valid.id)) {
    throw new DeliveryReturnError('DUPLICATE_SUBMIT', '该退回单已提交跟进，请勿重复提交');
  }
  submittedIds.add(valid.id);
  try {
    await client.post<{ ok: boolean }>(DELIVERY_RETURN_API.followUp, valid);
    return valid;
  } catch (err) {
    submittedIds.delete(valid.id);
    if (err instanceof DeliveryReturnError) throw err;
    throw new DeliveryReturnError('NETWORK_ERROR', `提交跟进失败: ${(err as Error).message}`);
  }
}

export interface DeliveryReturnPageProps {
  client: DeliveryReturnApiClient;
}

export function DeliveryReturnPage({ client }: DeliveryReturnPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<DeliveryReturnPageQuery['status']>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [data, setData] = useState<DeliveryReturnPageResult>({ items: [], total: 0, page: 1, pageSize });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submittedIds] = useState<Set<string>>(() => new Set<string>());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDeliveryReturnPage(client, { keyword, status, page, pageSize });
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(data.total / pageSize)), [data.total]);

  const onFollowUp = useCallback(
    async (id: string) => {
      setError(null);
      try {
        await submitFollowUp(client, { id, note }, submittedIds);
        setActiveId(null);
        setNote('');
        await load();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [client, note, submittedIds, load],
  );

  return (
    <div className="delivery-return-page" data-testid="delivery-return-page">
      <header className="delivery-return-page__header">
        <h1>客户退回跟进</h1>
        <p className="delivery-return-page__desc">查看客户退回单并记录跟进处理结果</p>
      </header>

      <section className="delivery-return-page__filters">
        <input
          aria-label="关键字"
          placeholder="按退回单号/客户搜索"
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
            setStatus(e.target.value as DeliveryReturnPageQuery['status']);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={String(o.value)} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="delivery-return-page__error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="delivery-return-page__table">
        <thead>
          <tr>
            <th>退回单号</th>
            <th>客户</th>
            <th>退回原因</th>
            <th>数量</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>跟进备注</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} className="delivery-return-page__empty">
                暂无客户退回记录
              </td>
            </tr>
          ) : (
            data.items.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.shipmentNo}</td>
                <td>{row.customerName}</td>
                <td>{row.returnReason}</td>
                <td>{row.quantity}</td>
                <td>{STATUS_LABEL[row.status] ?? row.status}</td>
                <td>{row.createdAt}</td>
                <td>{row.followUpNote || '-'}</td>
                <td>
                  {activeId === row.id ? (
                    <div className="delivery-return-page__followup">
                      <input
                        aria-label={`跟进备注-${row.id}`}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="填写跟进备注"
                      />
                      <button type="button" onClick={() => void onFollowUp(row.id)}>
                        提交
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveId(null);
                          setNote('');
                        }}
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(row.id);
                        setNote(row.followUpNote ?? '');
                      }}
                    >
                      跟进
                    </button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="delivery-return-page__pager">
        <span>共 {data.total} 条</span>
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default DeliveryReturnPage;
