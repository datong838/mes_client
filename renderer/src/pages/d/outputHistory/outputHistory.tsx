import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface OutputHistoryRecord {
  id: string;
  reportDate: string;
  reportNo: string;
  lineCode: string;
  productCode: string;
  productName: string;
  outputQty: number;
  unit: string;
  status: 'generated' | 'pending' | 'failed';
  generatedAt: string;
  generatedBy: string;
}

export interface OutputHistoryQuery {
  keyword?: string;
  status?: OutputHistoryRecord['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface OutputHistoryPage {
  items: OutputHistoryRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface OutputHistoryApi {
  page(query: OutputHistoryQuery): Promise<OutputHistoryPage>;
}

export type OutputHistoryErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class OutputHistoryError extends Error {
  readonly code: OutputHistoryErrorCode;
  constructor(code: OutputHistoryErrorCode, message: string) {
    super(message);
    this.name = 'OutputHistoryError';
    this.code = code;
  }
}

const STATUS_VALUES: ReadonlyArray<OutputHistoryRecord['status']> = [
  'generated',
  'pending',
  'failed',
];

const STATUS_LABEL: Record<OutputHistoryRecord['status'], string> = {
  generated: '已生成',
  pending: '生成中',
  failed: '生成失败',
};

const DEFAULT_PAGE_SIZE = 20;

export function validateQuery(query: OutputHistoryQuery): OutputHistoryQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new OutputHistoryError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new OutputHistoryError('INVALID_QUERY', 'pageSize 必须为 1~200 的整数');
  }
  const status = query.status ?? 'all';
  if (status !== 'all' && !STATUS_VALUES.includes(status)) {
    throw new OutputHistoryError('INVALID_QUERY', `非法状态: ${String(status)}`);
  }
  const keyword = (query.keyword ?? '').trim();
  if (keyword.length > 100) {
    throw new OutputHistoryError('INVALID_QUERY', 'keyword 长度不能超过 100');
  }
  return { keyword, status, page, pageSize };
}

function buildQueryString(query: OutputHistoryQuery): string {
  const params = new URLSearchParams();
  if (query.keyword) params.set('keyword', query.keyword);
  if (query.status && query.status !== 'all') params.set('status', query.status);
  params.set('page', String(query.page ?? 1));
  params.set('pageSize', String(query.pageSize ?? DEFAULT_PAGE_SIZE));
  return params.toString();
}

export function createHttpOutputHistoryApi(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
): OutputHistoryApi {
  const root = baseUrl.replace(/\/+$/, '');
  return {
    async page(query: OutputHistoryQuery): Promise<OutputHistoryPage> {
      const safe = validateQuery(query);
      let res: Response;
      try {
        res = await fetchImpl(`${root}/api/tnet/page/outputHistory?${buildQueryString(safe)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        throw new OutputHistoryError(
          'NETWORK_ERROR',
          `请求失败: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      if (!res.ok) {
        throw new OutputHistoryError('SERVER_ERROR', `服务端错误: HTTP ${res.status}`);
      }
      const body = (await res.json()) as Partial<OutputHistoryPage>;
      if (!body || !Array.isArray(body.items)) {
        throw new OutputHistoryError('SERVER_ERROR', '响应格式非法: 缺少 items');
      }
      return {
        items: body.items as OutputHistoryRecord[],
        total: typeof body.total === 'number' ? body.total : body.items.length,
        page: typeof body.page === 'number' ? body.page : safe.page ?? 1,
        pageSize: typeof body.pageSize === 'number' ? body.pageSize : safe.pageSize ?? DEFAULT_PAGE_SIZE,
      };
    },
  };
}

export interface OutputHistoryProps {
  api: OutputHistoryApi;
  initialKeyword?: string;
}

export function OutputHistory({ api, initialKeyword = '' }: OutputHistoryProps): JSX.Element {
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [status, setStatus] = useState<OutputHistoryRecord['status'] | 'all'>('all');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<OutputHistoryPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.page({ keyword, status, page, pageSize: DEFAULT_PAGE_SIZE });
      setData(result);
    } catch (err) {
      if (err instanceof OutputHistoryError) {
        setError(`[${err.code}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    void load();
  };

  return (
    <div className="page-output-history" data-testid="page-output-history">
      <header className="page-output-history__header">
        <h1>生产日报生成记录</h1>
        <p className="page-output-history__desc">查看生产日报的生成记录与状态</p>
      </header>

      <form className="page-output-history__filters" onSubmit={onSubmit}>
        <input
          type="text"
          aria-label="关键字"
          placeholder="日报编号 / 产线 / 产品"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as OutputHistoryRecord['status'] | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部状态</option>
          <option value="generated">已生成</option>
          <option value="pending">生成中</option>
          <option value="failed">生成失败</option>
        </select>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error !== null && (
        <div className="page-output-history__error" role="alert" data-testid="error">
          {error}
        </div>
      )}

      <table className="page-output-history__table">
        <thead>
          <tr>
            <th>日报编号</th>
            <th>日期</th>
            <th>产线</th>
            <th>产品</th>
            <th>产量</th>
            <th>状态</th>
            <th>生成时间</th>
            <th>生成人</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.reportNo}</td>
                <td>{row.reportDate}</td>
                <td>{row.lineCode}</td>
                <td>
                  {row.productCode} {row.productName}
                </td>
                <td>
                  {row.outputQty} {row.unit}
                </td>
                <td>{STATUS_LABEL[row.status] ?? row.status}</td>
                <td>{row.generatedAt}</td>
                <td>{row.generatedBy}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} data-testid="empty">
                {loading ? '加载中…' : '暂无记录'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="page-output-history__pager">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="pager-info">
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default OutputHistory;
