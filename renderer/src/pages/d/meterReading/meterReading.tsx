import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MeterReading {
  id: string;
  meterId: string;
  meterName: string;
  readingValue: number;
  unit: string;
  readAt: string;
  status: 'normal' | 'abnormal' | 'pending';
}

export interface MeterReadingQuery {
  keyword?: string;
  status?: MeterReading['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface MeterReadingListResult {
  items: MeterReading[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export interface MeterReadingPageProps {
  apiClient: ApiClientLike;
}

export type MeterReadingErrorCode =
  | 'INVALID_QUERY'
  | 'FETCH_FAILED'
  | 'DUPLICATE_SUBMIT';

export class MeterReadingError extends Error {
  readonly code: MeterReadingErrorCode;

  constructor(code: MeterReadingErrorCode, message: string) {
    super(message);
    this.name = 'MeterReadingError';
    this.code = code;
  }
}

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;
const VALID_STATUSES: ReadonlyArray<MeterReading['status'] | 'all'> = [
  'all',
  'normal',
  'abnormal',
  'pending',
];

export function validateQuery(query: MeterReadingQuery): Required<MeterReadingQuery> {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  const status = query.status ?? 'all';
  const keyword = (query.keyword ?? '').trim();

  if (!Number.isInteger(page) || page < 1) {
    throw new MeterReadingError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new MeterReadingError(
      'INVALID_QUERY',
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数`,
    );
  }
  if (!VALID_STATUSES.includes(status)) {
    throw new MeterReadingError('INVALID_QUERY', `status 非法: ${String(status)}`);
  }
  if (keyword.length > 128) {
    throw new MeterReadingError('INVALID_QUERY', 'keyword 长度不得超过 128');
  }

  return { keyword, status, page, pageSize };
}

export async function fetchMeterReadings(
  apiClient: ApiClientLike,
  query: MeterReadingQuery,
): Promise<MeterReadingListResult> {
  const safe = validateQuery(query);
  try {
    const result = await apiClient.get<MeterReadingListResult>(
      '/api/tnet/meter-readings',
      {
        keyword: safe.keyword,
        status: safe.status,
        page: safe.page,
        pageSize: safe.pageSize,
      },
    );
    if (!result || !Array.isArray(result.items)) {
      throw new MeterReadingError('FETCH_FAILED', '接口返回结构非法');
    }
    return result;
  } catch (err) {
    if (err instanceof MeterReadingError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new MeterReadingError('FETCH_FAILED', `读取抄表数据失败: ${message}`);
  }
}

const STATUS_LABEL: Record<MeterReading['status'], string> = {
  normal: '正常',
  abnormal: '异常',
  pending: '待处理',
};

const STATUS_COLOR: Record<MeterReading['status'], string> = {
  normal: '#16a34a',
  abnormal: '#dc2626',
  pending: '#d97706',
};

export function MeterReadingPage({ apiClient }: MeterReadingPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<MeterReading['status'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<MeterReadingListResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchMeterReadings(apiClient, {
        keyword,
        status,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      });
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [apiClient, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearch = useCallback(() => {
    if (submitting) {
      setError(new MeterReadingError('DUPLICATE_SUBMIT', '请求处理中，请勿重复提交').message);
      return;
    }
    setSubmitting(true);
    setPage(1);
    void load().finally(() => setSubmitting(false));
  }, [load, submitting]);

  const totalPages = useMemo(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  return (
    <div className="meter-reading-page" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>抄表读数</h2>
        <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>
          模块 TNET · 域 page · 数据来源 /api/tnet/meter-readings
        </p>
      </header>

      <section style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <input
          aria-label="关键字"
          placeholder="表计名称 / 编号"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ padding: '6px 8px', minWidth: 200 }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => setStatus(e.target.value as MeterReading['status'] | 'all')}
          style={{ padding: '6px 8px' }}
        >
          <option value="all">全部状态</option>
          <option value="normal">正常</option>
          <option value="abnormal">异常</option>
          <option value="pending">待处理</option>
        </select>
        <button type="button" onClick={handleSearch} disabled={loading || submitting}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div role="alert" style={{ color: '#dc2626', marginBottom: 12 }}>
          {error}
        </div>
      ) : null}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
        <thead>
          <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
            <th style={{ padding: 8 }}>表计编号</th>
            <th style={{ padding: 8 }}>表计名称</th>
            <th style={{ padding: 8 }}>读数</th>
            <th style={{ padding: 8 }}>单位</th>
            <th style={{ padding: 8 }}>抄表时间</th>
            <th style={{ padding: 8 }}>状态</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: 8 }}>{item.meterId}</td>
                <td style={{ padding: 8 }}>{item.meterName}</td>
                <td style={{ padding: 8 }}>{item.readingValue}</td>
                <td style={{ padding: 8 }}>{item.unit}</td>
                <td style={{ padding: 8 }}>{item.readAt}</td>
                <td style={{ padding: 8, color: STATUS_COLOR[item.status] }}>
                  {STATUS_LABEL[item.status]}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} style={{ padding: 16, textAlign: 'center', color: '#94a3b8' }}>
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default MeterReadingPage;
