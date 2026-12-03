import React from 'react';
import { Pager } from './Pager.js';

const PAGE_SIZE = 20;

export interface Column<T> {
  key: string;
  title: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
}

export interface LiveListProps<T> {
  title: string;
  subtitle?: string;
  path: string;
  /** 固定查询参数（服务端必填或默认筛选） */
  query?: Record<string, string | number | undefined>;
  /** 响应里数组所在的键：items / materials / rows … */
  listKey: string;
  totalKey?: string;
  columns: Column<T>[];
  note?: string;
}

function useList<T>(path: string, listKey: string, totalKey: string, page: number, extra?: Record<string, string | number | undefined>) {
  const [rows, setRows] = React.useState<T[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    for (const [k, v] of Object.entries(extra ?? {})) {
      if (v !== undefined && v !== '') params.append(k, String(v));
    }
    fetch(`${path}?${params.toString()}`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((body: Record<string, unknown>) => {
        if (!alive) return;
        const list = body[listKey];
        setRows(Array.isArray(list) ? (list as T[]) : []);
        const t = body[totalKey];
        setTotal(typeof t === 'number' ? t : Array.isArray(list) ? list.length : 0);
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [path, listKey, totalKey, page, JSON.stringify(extra ?? {})]);

  return { rows, total, loading, error };
}

export function LiveList<T extends object>(props: LiveListProps<T>): React.ReactElement {
  const { title, subtitle, path, query, listKey, totalKey = 'total', columns, note } = props;
  const [page, setPage] = React.useState(1);
  const { rows, total, loading, error } = useList<T>(path, listKey, totalKey, page, query);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="live-list">
      <header className="live-list__header">
        <h1>{title}</h1>
        {subtitle ? <p className="live-list__subtitle">{subtitle}</p> : null}
      </header>

      {note ? <div className="live-list__note">{note}</div> : null}
      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      <section className="live-list__summary">
        <span>共 {total} 条</span>
        <span>本页 {rows.length} 条</span>
      </section>

      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={c.align === 'right' ? { textAlign: 'right' } : undefined}>
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={(row as { id?: string }).id ?? `${i}`}>
                {columns.map((c) => (
                  <td key={c.key} style={c.align === 'right' ? { textAlign: 'right' } : undefined}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>

      <Pager page={page} pages={pages} onChange={setPage} total={total} size={PAGE_SIZE} label={`${title}分页`} />
    </div>
  );
}

