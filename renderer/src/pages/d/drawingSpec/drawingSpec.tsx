import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface DrawingSpecItem {
  id: string;
  drawingNo: string;
  name: string;
  revision: string;
  specParams: Record<string, string | number>;
  updatedAt: string;
}

export interface DrawingSpecApi {
  list(query: { keyword?: string; page: number; pageSize: number }): Promise<{
    items: DrawingSpecItem[];
    total: number;
  }>;
  get(id: string): Promise<DrawingSpecItem>;
}

export type ErrorCode =
  | 'INVALID_QUERY'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export interface PageError {
  code: ErrorCode;
  message: string;
}

export interface DrawingSpecPageProps {
  api: DrawingSpecApi;
  initialKeyword?: string;
  pageSize?: number;
}

const DEFAULT_PAGE_SIZE = 10;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateQuery(input: {
  keyword?: string;
  page: number;
  pageSize: number;
}): PageError | null {
  if (!Number.isInteger(input.page) || input.page < 1) {
    return { code: 'INVALID_QUERY', message: 'page 必须为 >=1 的整数' };
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 100) {
    return { code: 'INVALID_QUERY', message: 'pageSize 必须为 1-100 的整数' };
  }
  if (input.keyword !== undefined && typeof input.keyword !== 'string') {
    return { code: 'INVALID_QUERY', message: 'keyword 必须为字符串' };
  }
  return null;
}

export function validateId(id: unknown): PageError | null {
  if (!isNonEmptyString(id)) {
    return { code: 'INVALID_QUERY', message: 'id 不能为空' };
  }
  return null;
}

function toPageError(err: unknown): PageError {
  if (err && typeof err === 'object' && 'code' in err && 'message' in err) {
    const code = (err as { code: unknown }).code;
    const message = (err as { message: unknown }).message;
    if (typeof code === 'string' && typeof message === 'string') {
      return { code: code as ErrorCode, message };
    }
  }
  if (err instanceof Error) {
    return { code: 'UNKNOWN_ERROR', message: err.message };
  }
  return { code: 'UNKNOWN_ERROR', message: '未知错误' };
}

export const DrawingSpecPage: React.FC<DrawingSpecPageProps> = ({
  api,
  initialKeyword = '',
  pageSize = DEFAULT_PAGE_SIZE,
}) => {
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<DrawingSpecItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [selected, setSelected] = useState<DrawingSpecItem | null>(null);

  const load = useCallback(async () => {
    const query = { keyword: keyword.trim(), page, pageSize };
    const invalid = validateQuery(query);
    if (invalid) {
      setError(invalid);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await api.list(query);
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError(toPageError(err));
    } finally {
      setLoading(false);
    }
  }, [api, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSelect = useCallback(
    async (id: string) => {
      const invalid = validateId(id);
      if (invalid) {
        setError(invalid);
        return;
      }
      setError(null);
      try {
        const detail = await api.get(id);
        setSelected(detail);
      } catch (err) {
        setError(toPageError(err));
      }
    },
    [api],
  );

  const totalPages = useMemo(
    () => (pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1),
    [total, pageSize],
  );

  return (
    <div className="drawing-spec-page" data-testid="drawing-spec-page">
      <header className="drawing-spec-header">
        <h1>图纸与规格参数</h1>
        <div className="drawing-spec-search">
          <input
            aria-label="关键字"
            value={keyword}
            placeholder="图纸编号 / 名称"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
          <button type="button" onClick={() => void load()}>
            查询
          </button>
        </div>
      </header>

      {error ? (
        <div className="drawing-spec-error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? <div data-testid="loading">加载中…</div> : null}

      <table className="drawing-spec-table">
        <thead>
          <tr>
            <th>图纸编号</th>
            <th>名称</th>
            <th>版本</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={5} data-testid="empty-row">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.drawingNo}</td>
                <td>{item.name}</td>
                <td>{item.revision}</td>
                <td>{item.updatedAt}</td>
                <td>
                  <button type="button" onClick={() => void handleSelect(item.id)}>
                    查看
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="drawing-spec-pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="pager-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>

      {selected ? (
        <section className="drawing-spec-detail" data-testid="detail-panel">
          <h2>
            {selected.drawingNo} - {selected.name}
          </h2>
          <dl>
            {Object.entries(selected.specParams).map(([key, value]) => (
              <React.Fragment key={key}>
                <dt>{key}</dt>
                <dd>{String(value)}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
};

export default DrawingSpecPage;
