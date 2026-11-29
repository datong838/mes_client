import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MoldUsageRecord {
  id: string;
  moldCode: string;
  moldName: string;
  machineCode: string;
  operator: string;
  usageCount: number;
  maxUsageCount: number;
  lastUsedAt: string;
  nextMaintainAt: string;
  status: 'in_use' | 'idle' | 'maintaining' | 'retired';
}

export interface MoldUsageListResponse {
  items: MoldUsageRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MoldUsageQuery {
  keyword?: string;
  status?: MoldUsageRecord['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface MoldUsageApi {
  list(query: MoldUsageQuery): Promise<MoldUsageListResponse>;
}

export type MoldUsageErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class MoldUsageError extends Error {
  readonly code: MoldUsageErrorCode;
  constructor(code: MoldUsageErrorCode, message: string) {
    super(message);
    this.name = 'MoldUsageError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<MoldUsageRecord['status'], string> = {
  in_use: '使用中',
  idle: '空闲',
  maintaining: '维护中',
  retired: '已报废',
};

const STATUS_OPTIONS: Array<{ value: MoldUsageQuery['status']; label: string }> = [
  { value: 'all', label: '全部状态' },
  { value: 'in_use', label: '使用中' },
  { value: 'idle', label: '空闲' },
  { value: 'maintaining', label: '维护中' },
  { value: 'retired', label: '已报废' },
];

const DEFAULT_PAGE_SIZE = 10;

export function validateQuery(query: MoldUsageQuery): MoldUsageQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new MoldUsageError('INVALID_QUERY', 'page 必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new MoldUsageError('INVALID_QUERY', 'pageSize 必须为 1-100 的整数');
  }
  const status = query.status ?? 'all';
  if (status !== 'all' && !(status in STATUS_LABEL)) {
    throw new MoldUsageError('INVALID_QUERY', `非法状态: ${String(status)}`);
  }
  const keyword = (query.keyword ?? '').trim();
  return { keyword, status, page, pageSize };
}

export function computeMaintainReminder(record: MoldUsageRecord): {
  ratio: number;
  level: 'normal' | 'warning' | 'danger';
  text: string;
} {
  const max = record.maxUsageCount > 0 ? record.maxUsageCount : 1;
  const ratio = Math.min(record.usageCount / max, 1);
  let level: 'normal' | 'warning' | 'danger' = 'normal';
  if (ratio >= 0.9) {
    level = 'danger';
  } else if (ratio >= 0.7) {
    level = 'warning';
  }
  const text =
    level === 'danger'
      ? '已接近寿命上限，请立即安排维护'
      : level === 'warning'
        ? '使用次数偏高，建议近期维护'
        : '使用正常';
  return { ratio, level, text };
}

export interface MoldUsagePageProps {
  api: MoldUsageApi;
}

export function MoldUsagePage({ api }: MoldUsagePageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<MoldUsageQuery['status']>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MoldUsageListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, status, page, pageSize: DEFAULT_PAGE_SIZE });
      const res = await api.list(query);
      setData(res);
    } catch (e) {
      if (e instanceof MoldUsageError) {
        setError(`[${e.code}] ${e.message}`);
      } else if (e instanceof Error) {
        setError(`[NETWORK_ERROR] ${e.message}`);
      } else {
        setError('[SERVER_ERROR] 未知错误');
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

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    void load();
  };

  return (
    <div className="mold-usage-page" data-testid="mold-usage-page">
      <header className="mold-usage-header">
        <h1>模具使用与维护提醒</h1>
        <p className="mold-usage-subtitle">监控模具使用次数，提前预警维护节点</p>
      </header>

      <form className="mold-usage-filters" onSubmit={onSubmit}>
        <input
          type="text"
          aria-label="关键字"
          placeholder="模具编码 / 名称 / 机台"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as MoldUsageQuery['status'])}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={String(opt.value)} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="mold-usage-error" role="alert" data-testid="mold-usage-error">
          {error}
        </div>
      ) : null}

      <table className="mold-usage-table">
        <thead>
          <tr>
            <th>模具编码</th>
            <th>模具名称</th>
            <th>机台</th>
            <th>操作员</th>
            <th>使用次数</th>
            <th>状态</th>
            <th>最近使用</th>
            <th>下次维护</th>
            <th>维护提醒</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => {
              const reminder = computeMaintainReminder(item);
              return (
                <tr key={item.id} data-testid={`mold-row-${item.id}`}>
                  <td>{item.moldCode}</td>
                  <td>{item.moldName}</td>
                  <td>{item.machineCode}</td>
                  <td>{item.operator}</td>
                  <td>
                    {item.usageCount} / {item.maxUsageCount}
                  </td>
                  <td>{STATUS_LABEL[item.status]}</td>
                  <td>{item.lastUsedAt}</td>
                  <td>{item.nextMaintainAt}</td>
                  <td className={`reminder reminder-${reminder.level}`}>{reminder.text}</td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={9} className="mold-usage-empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="mold-usage-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="mold-usage-pager-info">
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
    </div>
  );
}

export default MoldUsagePage;
