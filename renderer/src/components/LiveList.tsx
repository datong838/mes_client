import React from 'react';
import { Pager } from './Pager.js';
import { ProtoPage, ProtoSection, ProtoStatus, type ProtoStep, type ProtoTab } from './ProtoLayout.js';
import { emptyText, explainHttpError } from '../lib/emptyText.js';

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
  /** 视觉稿：业务编号，如 "WH-01 / 库存总览" */
  eyebrow?: string;
  /** 视觉稿：步骤页签条 */
  tabs?: ProtoTab[];
  /** 视觉稿：本域 5 步流程条 */
  steps?: ProtoStep[];
  /** 视觉稿：卡片标题条下方的口径说明（note 是顶部提示条，两者不同） */
  lead?: string;
  /** 卡片标题；缺省用 title */
  sectionTitle?: string;
  path: string;
  /** 固定查询参数（服务端必填或默认筛选） */
  query?: Record<string, string | number | undefined>;
  /** 响应里数组所在的键：items / materials / rows … */
  listKey: string;
  totalKey?: string;
  columns: Column<T>[];
  note?: string;
  /** H06 §2.2：空态主语（业务名，如 设备/财务/库存明细），缺省「数据」仅兜底 */
  emptySubject?: string;
  /** 2026-12-21 第三十一轮：卡片底部办理入口（链上下环节链接） */
  chainLinks?: Array<{ href: string; label: string }>;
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
  const {
    title,
    subtitle,
    eyebrow,
    tabs,
    steps,
    lead,
    sectionTitle,
    path,
    query,
    listKey,
    totalKey = 'total',
    columns,
    note,
    emptySubject,
    chainLinks,
  } = props;
  const [page, setPage] = React.useState(1);
  // H06 §2.2-①：切工作范围/查询条件变化 → 回第 1 页（防旧页码残留造成「有总数却是空表」错觉）
  const queryKey = JSON.stringify(query ?? {});
  React.useEffect(() => {
    setPage(1);
  }, [queryKey]);
  const { rows, total, loading, error } = useList<T>(path, listKey, totalKey, page, query);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="live-list">
      <ProtoPage
        eyebrow={eyebrow}
        title={title}
        hint={subtitle}
        tabs={tabs}
        steps={steps}
        status={
          <ProtoStatus
            items={[
              { label: '共', value: `${total} 条`, tone: 'blue' },
              { label: '本页', value: `${rows.length} 条` },
              { label: '页', value: `${page} / ${pages}` },
            ]}
          />
        }
        notice={note ? <div className="notice"><span>{note}</span></div> : undefined}
      >
        {error ? (
          <div className="notice" role="alert">
            <span>{explainHttpError(error)}</span>
          </div>
        ) : null}

        <ProtoSection title={sectionTitle ?? title} meta={`共 ${total} 条`} lead={lead}>
          <div className="table-scroll">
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
                    <td colSpan={columns.length}>
                      {loading
                        ? '加载中…'
                        : error
                          ? '查询失败，原因见上方提示'
                          : emptyText('empty', { subject: emptySubject ?? '数据' })}
                    </td>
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
          </div>

          <Pager page={page} pages={pages} onChange={setPage} total={total} size={PAGE_SIZE} label={`${title}分页`} />
          {chainLinks?.length ? (
            <div className="live-chain-links">
              {chainLinks.map((l) => (
                <a key={l.href} href={l.href}>{l.label}</a>
              ))}
            </div>
          ) : null}
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

