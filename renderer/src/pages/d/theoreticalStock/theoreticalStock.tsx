import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface TheoreticalStockRow {
  id: string;
  materialCode: string;
  materialName: string;
  warehouseCode: string;
  warehouseName: string;
  unit: string;
  theoreticalQty: number;
  actualQty: number;
  diffQty: number;
  updatedAt: string;
}

export interface TheoreticalStockQuery {
  keyword?: string;
  warehouseCode?: string;
  page?: number;
  pageSize?: number;
}

export interface TheoreticalStockPage {
  rows: TheoreticalStockRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const THEORETICAL_STOCK_API_PATH = '/api/tnet/page/theoreticalStock';

export const ERROR_CODES = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export function validateQuery(input: TheoreticalStockQuery): { ok: true; value: Required<Pick<TheoreticalStockQuery, 'page' | 'pageSize'>> & TheoreticalStockQuery } | { ok: false; error: ApiErrorShape } {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'page 必须为 >=1 的整数' } };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'pageSize 必须为 1-200 的整数' } };
  }
  if (input.keyword !== undefined && input.keyword.length > 64) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'keyword 长度不能超过 64' } };
  }
  if (input.warehouseCode !== undefined && !/^[A-Za-z0-9_-]{0,32}$/.test(input.warehouseCode)) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'warehouseCode 格式非法' } };
  }
  return { ok: true, value: { ...input, page, pageSize } };
}

export async function fetchTheoreticalStock(client: HttpClientLike, query: TheoreticalStockQuery): Promise<TheoreticalStockPage> {
  const checked = validateQuery(query);
  if (!checked.ok) {
    throw new ApiError(checked.error.code, checked.error.message);
  }
  const q = checked.value;
  try {
    const res = await client.get<TheoreticalStockPage>(THEORETICAL_STOCK_API_PATH, {
      keyword: q.keyword,
      warehouseCode: q.warehouseCode,
      page: q.page,
      pageSize: q.pageSize,
    });
    if (!res || !Array.isArray(res.rows)) {
      throw new ApiError(ERROR_CODES.SERVER, '服务端返回数据格式非法');
    }
    return res;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : '网络请求失败';
    throw new ApiError(ERROR_CODES.NETWORK, message);
  }
}

export interface TheoreticalStockProps {
  client: HttpClientLike;
  initialQuery?: TheoreticalStockQuery;
}

export function TheoreticalStockPage(props: TheoreticalStockProps): JSX.Element {
  const { client, initialQuery } = props;
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [warehouseCode, setWarehouseCode] = useState<string>(initialQuery?.warehouseCode ?? '');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [pageSize] = useState<number>(initialQuery?.pageSize ?? 20);
  const [data, setData] = useState<TheoreticalStockPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTheoreticalStock(client, {
        keyword: keyword.trim() === '' ? undefined : keyword.trim(),
        warehouseCode: warehouseCode.trim() === '' ? undefined : warehouseCode.trim(),
        page,
        pageSize,
      });
      setData(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({ code: ERROR_CODES.NETWORK, message: '未知错误' });
      }
    } finally {
      setLoading(false);
    }
  }, [client, keyword, warehouseCode, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (!data || data.pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <div className="page-theoretical-stock" data-testid="page-theoretical-stock">
      <header className="page-header">
        <h1>理论订单库存</h1>
      </header>
      <form className="filter-bar" onSubmit={onSubmit}>
        <label>
          物料关键字
          <input
            type="text"
            value={keyword}
            placeholder="物料编码/名称"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          仓库编码
          <input
            type="text"
            value={warehouseCode}
            placeholder="如 WH01"
            onChange={(e) => setWarehouseCode(e.target.value)}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>
      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}
      <table className="data-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>仓库</th>
            <th>单位</th>
            <th>理论库存</th>
            <th>实际库存</th>
            <th>差异</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {data && data.rows.length > 0 ? (
            data.rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.materialCode}</td>
                <td>{row.materialName}</td>
                <td>
                  {row.warehouseName}({row.warehouseCode})
                </td>
                <td>{row.unit}</td>
                <td>{row.theoreticalQty}</td>
                <td>{row.actualQty}</td>
                <td className={row.diffQty === 0 ? 'diff-zero' : 'diff-nonzero'}>{row.diffQty}</td>
                <td>{row.updatedAt}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} className="empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <footer className="pager">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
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

export default TheoreticalStockPage;
