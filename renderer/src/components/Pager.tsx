import React from 'react';

export interface PagerProps {
  /** 当前页，1 起 */
  page: number;
  /** 总页数 */
  pages: number;
  onChange: (page: number) => void;
  /** 总记录数（用于「共 N 条」） */
  total?: number;
  /** 每页条数（用于「每页 N 条」） */
  size?: number;
  unit?: string;
  label?: string;
}

/**
 * 列表分页条 —— 与视觉稿 shared/pager.css 一致：
 * 上一页 / 页码（首末页 + 当前前后各一，中间省略）/ 下一页 / 共 N 条 · 每页 M 条。
 * 只负责展示与回调，页码由调用方持有（便于服务端分页或本地切页）。
 */
export function Pager({
  page,
  pages,
  onChange,
  total,
  size,
  unit = '条',
  label = '列表分页',
}: PagerProps): React.ReactElement | null {
  const safePages = Math.max(1, Math.floor(pages) || 1);
  const current = Math.min(Math.max(1, Math.floor(page) || 1), safePages);

  if (safePages <= 1 && total === undefined) {
    return null;
  }

  const items: Array<number | '…'> = [];
  if (safePages <= 7) {
    for (let i = 1; i <= safePages; i += 1) items.push(i);
  } else {
    items.push(1);
    if (current > 3) items.push('…');
    for (let i = Math.max(2, current - 1); i <= Math.min(safePages - 1, current + 1); i += 1) items.push(i);
    if (current < safePages - 2) items.push('…');
    items.push(safePages);
  }

  return (
    <div className="pager" role="group" aria-label={label}>
      <button type="button" className="pager-step" disabled={current <= 1} onClick={() => onChange(current - 1)}>
        上一页
      </button>
      <div className="pager-nums">
        {items.map((item, index) =>
          item === '…' ? (
            <span className="pager-gap" key={`gap-${index}`} aria-hidden="true">
              …
            </span>
          ) : (
            <button
              type="button"
              key={item}
              className={`pager-num${item === current ? ' is-current' : ''}`}
              aria-current={item === current ? 'page' : undefined}
              onClick={() => onChange(item)}
            >
              {item}
            </button>
          ),
        )}
      </div>
      <span className="pager-page">
        第 {current} / {safePages} 页
      </span>
      <button
        type="button"
        className="pager-step"
        disabled={current >= safePages}
        onClick={() => onChange(current + 1)}
      >
        下一页
      </button>
      <span className="pager-meta">
        {total !== undefined ? `共 ${total} ${unit}` : ''}
        {size ? ` · 每页 ${size} ${unit}` : ''}
      </span>
    </div>
  );
}

export default Pager;

/**
 * 本地分页：给「一次拿全量、页面自己渲染」的表格用。
 * 返回当前页切片与分页信息，避免每页各写一遍 slice 边界。
 */
export function usePagedRows<T>(rows: readonly T[], size = 20): {
  page: number;
  setPage: (p: number) => void;
  pages: number;
  total: number;
  size: number;
  visible: T[];
} {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const [page, setPageRaw] = React.useState(1);
  // 数据变化后页码越界时自动回到末页，避免出现空表
  React.useEffect(() => {
    setPageRaw((p) => Math.min(Math.max(1, p), pages));
  }, [pages]);
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  const visible = React.useMemo(() => rows.slice(start, start + size), [rows, start, size]);
  return { page: current, setPage: setPageRaw, pages, total, size, visible };
}
