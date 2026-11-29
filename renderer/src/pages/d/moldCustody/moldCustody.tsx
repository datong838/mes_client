import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MoldCustodyRecord {
  id: string;
  moldCode: string;
  moldName: string;
  fromUser: string;
  toUser: string;
  fromDept: string;
  toDept: string;
  handoverAt: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  remark: string;
}

export interface MoldCustodyQuery {
  moldCode?: string;
  status?: MoldCustodyRecord['status'] | '';
  page: number;
  pageSize: number;
}

export interface MoldCustodyPage {
  items: MoldCustodyRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export type ApiErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

export class MoldCustodyApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;

  constructor(code: ApiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'MoldCustodyApiError';
    this.code = code;
    this.status = status;
  }
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

const STATUS_VALUES: ReadonlyArray<MoldCustodyRecord['status']> = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
];

function isMoldCustodyStatus(value: unknown): value is MoldCustodyRecord['status'] {
  return typeof value === 'string' && (STATUS_VALUES as ReadonlyArray<string>).includes(value);
}

export function validateQuery(q: MoldCustodyQuery): void {
  if (q == null || typeof q !== 'object') {
    throw new MoldCustodyApiError('INVALID_QUERY', 'query 不能为空');
  }
  if (!Number.isInteger(q.page) || q.page < 1) {
    throw new MoldCustodyApiError('INVALID_QUERY', 'page 必须是 >= 1 的整数');
  }
  if (!Number.isInteger(q.pageSize) || q.pageSize < 1 || q.pageSize > 200) {
    throw new MoldCustodyApiError('INVALID_QUERY', 'pageSize 必须是 1~200 的整数');
  }
  if (q.moldCode != null && typeof q.moldCode !== 'string') {
    throw new MoldCustodyApiError('INVALID_QUERY', 'moldCode 必须是字符串');
  }
  if (q.status != null && q.status !== '' && !isMoldCustodyStatus(q.status)) {
    throw new MoldCustodyApiError('INVALID_QUERY', 'status 取值非法');
  }
}

export function createFetchHttpClient(): HttpClientLike {
  return {
    async get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T> {
      const search = new URLSearchParams();
      if (params) {
        for (const [key, value] of Object.entries(params)) {
          if (value !== undefined && value !== '') {
            search.set(key, String(value));
          }
        }
      }
      const qs = search.toString();
      const fullUrl = qs.length > 0 ? `${url}?${qs}` : url;
      let res: Response;
      try {
        res = await fetch(fullUrl, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new MoldCustodyApiError('NETWORK_ERROR', `网络请求失败: ${msg}`);
      }
      if (!res.ok) {
        throw new MoldCustodyApiError('HTTP_ERROR', `HTTP ${res.status}`, res.status);
      }
      try {
        return (await res.json()) as T;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new MoldCustodyApiError('INVALID_RESPONSE', `响应解析失败: ${msg}`);
      }
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRecord(raw: unknown): MoldCustodyRecord {
  if (!isRecord(raw)) {
    throw new MoldCustodyApiError('INVALID_RESPONSE', '记录格式非法');
  }
  const status = raw.status;
  if (!isMoldCustodyStatus(status)) {
    throw new MoldCustodyApiError('INVALID_RESPONSE', '记录 status 非法');
  }
  const id = raw.id;
  const moldCode = raw.moldCode;
  const moldName = raw.moldName;
  const fromUser = raw.fromUser;
  const toUser = raw.toUser;
  const fromDept = raw.fromDept;
  const toDept = raw.toDept;
  const handoverAt = raw.handoverAt;
  const remark = raw.remark;
  if (
    typeof id !== 'string' ||
    typeof moldCode !== 'string' ||
    typeof moldName !== 'string' ||
    typeof fromUser !== 'string' ||
    typeof toUser !== 'string' ||
    typeof fromDept !== 'string' ||
    typeof toDept !== 'string' ||
    typeof handoverAt !== 'string'
  ) {
    throw new MoldCustodyApiError('INVALID_RESPONSE', '记录字段缺失或类型非法');
  }
  return {
    id,
    moldCode,
    moldName,
    fromUser,
    toUser,
    fromDept,
    toDept,
    handoverAt,
    status,
    remark: typeof remark === 'string' ? remark : '',
  };
}

function toPage(raw: unknown, query: MoldCustodyQuery): MoldCustodyPage {
  if (!isRecord(raw)) {
    throw new MoldCustodyApiError('INVALID_RESPONSE', '分页响应格式非法');
  }
  const rawItems = raw.items;
  if (!Array.isArray(rawItems)) {
    throw new MoldCustodyApiError('INVALID_RESPONSE', 'items 必须是数组');
  }
  const items = rawItems.map((item: unknown) => toRecord(item));
  const total = typeof raw.total === 'number' ? raw.total : items.length;
  const page = typeof raw.page === 'number' ? raw.page : query.page;
  const pageSize = typeof raw.pageSize === 'number' ? raw.pageSize : query.pageSize;
  return { items, total, page, pageSize };
}

export async function fetchMoldCustodyPage(
  client: HttpClientLike,
  query: MoldCustodyQuery,
): Promise<MoldCustodyPage> {
  validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.moldCode != null && query.moldCode !== '') {
    params.moldCode = query.moldCode;
  }
  if (query.status != null && query.status !== '') {
    params.status = query.status;
  }
  const raw = await client.get<unknown>('/api/tnet/mold-custody', params);
  return toPage(raw, query);
}

export interface MoldCustodyPageProps {
  client?: HttpClientLike;
  initialQuery?: Partial<MoldCustodyQuery>;
}

const STATUS_LABEL: Record<MoldCustodyRecord['status'], string> = {
  PENDING: '待接收',
  ACCEPTED: '已接收',
  REJECTED: '已拒绝',
};

const STATUS_COLOR: Record<MoldCustodyRecord['status'], string> = {
  PENDING: '#d48806',
  ACCEPTED: '#389e0d',
  REJECTED: '#cf1322',
};

const DEFAULT_PAGE_SIZE = 10;

export default function MoldCustodyPage(props: MoldCustodyPageProps): React.ReactElement {
  const client = useMemo<HttpClientLike>(() => props.client ?? createFetchHttpClient(), [props.client]);

  const [moldCode, setMoldCode] = useState<string>(props.initialQuery?.moldCode ?? '');
  const [status, setStatus] = useState<MoldCustodyRecord['status'] | ''>(
    props.initialQuery?.status ?? '',
  );
  const [page, setPage] = useState<number>(props.initialQuery?.page ?? 1);
  const [pageSize] = useState<number>(props.initialQuery?.pageSize ?? DEFAULT_PAGE_SIZE);

  const [data, setData] = useState<MoldCustodyPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const load = useCallback(
    async (query: MoldCustodyQuery): Promise<void> => {
      setLoading(true);
      setError('');
      try {
        const result = await fetchMoldCustodyPage(client, query);
        setData(result);
      } catch (err) {
        if (err instanceof MoldCustodyApiError) {
          setError(`${err.code}: ${err.message}`);
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          setError(msg);
        }
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [client],
  );

  useEffect(() => {
    const query: MoldCustodyQuery = {
      page,
      pageSize,
      moldCode: moldCode.trim() === '' ? undefined : moldCode.trim(),
      status: status === '' ? '' : status,
    };
    void load(query);
  }, [load, page, pageSize, moldCode, status]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const onSearch = useCallback((): void => {
    setPage(1);
  }, []);

  const onReset = useCallback((): void => {
    setMoldCode('');
    setStatus('');
    setPage(1);
  }, []);

  return (
    <div style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <h2 style={{ margin: '0 0 12px' }}>模具交接查看</h2>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <input
          aria-label="模具编号"
          placeholder="模具编号"
          value={moldCode}
          onChange={(e) => setMoldCode(e.target.value)}
          style={{ padding: '4px 8px', width: 180 }}
        />
        <select
          aria-label="交接状态"
          value={status}
          onChange={(e) => {
            const v = e.target.value;
            setStatus(isMoldCustodyStatus(v) ? v : '');
          }}
          style={{ padding: '4px 8px' }}
        >
          <option value="">全部状态</option>
          <option value="PENDING">待接收</option>
          <option value="ACCEPTED">已接收</option>
          <option value="REJECTED">已拒绝</option>
        </select>
        <button type="button" onClick={onSearch}>
          查询
        </button>
        <button type="button" onClick={onReset}>
          重置
        </button>
      </div>

      {loading ? <div>加载中…</div> : null}
      {error !== '' ? <div style={{ color: '#cf1322', marginBottom: 8 }}>{error}</div> : null}

      {!loading && error === '' && data ? (
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              {['模具编号', '模具名称', '交出人', '接收人', '交出部门', '接收部门', '交接时间', '状态', '备注'].map(
                (h) => (
                  <th
                    key={h}
                    style={{ border: '1px solid #d9d9d9', padding: '6px 8px', background: '#fafafa' }}
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ border: '1px solid #d9d9d9', padding: 12, textAlign: 'center' }}>
                  暂无数据
                </td>
              </tr>
            ) : (
              data.items.map((row) => (
                <tr key={row.id}>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.moldCode}</td>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.moldName}</td>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.fromUser}</td>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.toUser}</td>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.fromDept}</td>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.toDept}</td>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.handoverAt}</td>
                  <td
                    style={{
                      border: '1px solid #d9d9d9',
                      padding: '6px 8px',
                      color: STATUS_COLOR[row.status],
                    }}
                  >
                    {STATUS_LABEL[row.status]}
                  </td>
                  <td style={{ border: '1px solid #d9d9d9', padding: '6px 8px' }}>{row.remark}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      ) : null}

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {data ? data.page : page} / {totalPages} 页，共 {data ? data.total : 0} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </div>
    </div>
  );
}
