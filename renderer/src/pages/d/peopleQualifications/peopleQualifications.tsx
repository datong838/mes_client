import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface QualificationRecord {
  id: string;
  personId: string;
  personName: string;
  department: string;
  position: string;
  qualificationName: string;
  qualificationLevel: string;
  certificateNo: string;
  issuedAt: string;
  expiresAt: string;
  status: 'valid' | 'expiring' | 'expired' | 'revoked';
}

export interface QualificationQuery {
  keyword?: string;
  status?: QualificationRecord['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface QualificationPage {
  items: QualificationRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export interface PeopleQualificationsApi {
  list(query: QualificationQuery): Promise<QualificationPage>;
}

const API_BASE = '/api/tnet/page/peopleQualifications';

export function createPeopleQualificationsApi(http: HttpClientLike): PeopleQualificationsApi {
  return {
    async list(query: QualificationQuery): Promise<QualificationPage> {
      const params: Record<string, string | number | undefined> = {
        keyword: query.keyword,
        status: query.status === 'all' ? undefined : query.status,
        page: query.page,
        pageSize: query.pageSize,
      };
      const raw = await http.get<unknown>(API_BASE, params);
      return parseQualificationPage(raw);
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const STATUS_SET: ReadonlySet<string> = new Set(['valid', 'expiring', 'expired', 'revoked']);

export function parseQualificationRecord(raw: unknown): QualificationRecord {
  if (!isRecord(raw)) {
    throw new ApiError('E_BAD_PAYLOAD', '资格记录格式非法');
  }
  const status = raw['status'];
  if (typeof status !== 'string' || !STATUS_SET.has(status)) {
    throw new ApiError('E_BAD_PAYLOAD', '资格状态非法');
  }
  const str = (key: string): string => {
    const v = raw[key];
    if (typeof v !== 'string') {
      throw new ApiError('E_BAD_PAYLOAD', `字段 ${key} 缺失或类型错误`);
    }
    return v;
  };
  return {
    id: str('id'),
    personId: str('personId'),
    personName: str('personName'),
    department: str('department'),
    position: str('position'),
    qualificationName: str('qualificationName'),
    qualificationLevel: str('qualificationLevel'),
    certificateNo: str('certificateNo'),
    issuedAt: str('issuedAt'),
    expiresAt: str('expiresAt'),
    status: status as QualificationRecord['status'],
  };
}

export function parseQualificationPage(raw: unknown): QualificationPage {
  if (!isRecord(raw)) {
    throw new ApiError('E_BAD_PAYLOAD', '分页数据格式非法');
  }
  const itemsRaw = raw['items'];
  if (!Array.isArray(itemsRaw)) {
    throw new ApiError('E_BAD_PAYLOAD', 'items 必须为数组');
  }
  const total = raw['total'];
  const page = raw['page'];
  const pageSize = raw['pageSize'];
  if (typeof total !== 'number' || typeof page !== 'number' || typeof pageSize !== 'number') {
    throw new ApiError('E_BAD_PAYLOAD', '分页字段类型错误');
  }
  return {
    items: itemsRaw.map(parseQualificationRecord),
    total,
    page,
    pageSize,
  };
}

export function validateQuery(query: QualificationQuery): QualificationQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError('E_INVALID_ARG', 'page 必须为正整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ApiError('E_INVALID_ARG', 'pageSize 必须在 1-200 之间');
  }
  const status = query.status ?? 'all';
  if (status !== 'all' && !STATUS_SET.has(status)) {
    throw new ApiError('E_INVALID_ARG', 'status 取值非法');
  }
  const keyword = query.keyword?.trim();
  return { keyword: keyword && keyword.length > 0 ? keyword : undefined, status, page, pageSize };
}

export interface PeopleQualificationsPageProps {
  api: PeopleQualificationsApi;
}

const STATUS_LABEL: Record<QualificationRecord['status'], string> = {
  valid: '有效',
  expiring: '即将到期',
  expired: '已过期',
  revoked: '已吊销',
};

export function PeopleQualificationsPage(props: PeopleQualificationsPageProps): JSX.Element {
  const { api } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<QualificationRecord['status'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [data, setData] = useState<QualificationPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, status, page, pageSize });
      const result = await api.list(query);
      setData(result);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(`${err.code}: ${err.message}`);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('未知错误');
      }
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data || data.pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  return (
    <div className="people-qualifications-page" data-testid="people-qualifications-page">
      <header className="page-header">
        <h1>人员任职与资格</h1>
      </header>
      <section className="filters">
        <input
          aria-label="关键字"
          placeholder="姓名 / 工号 / 证书编号"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="资格状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as QualificationRecord['status'] | 'all');
            setPage(1);
          }}
        >
          <option value="all">全部状态</option>
          <option value="valid">有效</option>
          <option value="expiring">即将到期</option>
          <option value="expired">已过期</option>
          <option value="revoked">已吊销</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>
      {error ? (
        <div className="error" role="alert">
          {error}
        </div>
      ) : null}
      <table className="qualification-table">
        <thead>
          <tr>
            <th>姓名</th>
            <th>部门</th>
            <th>岗位</th>
            <th>资格名称</th>
            <th>等级</th>
            <th>证书编号</th>
            <th>发证日期</th>
            <th>到期日期</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id}>
                <td>{item.personName}</td>
                <td>{item.department}</td>
                <td>{item.position}</td>
                <td>{item.qualificationName}</td>
                <td>{item.qualificationLevel}</td>
                <td>{item.certificateNo}</td>
                <td>{item.issuedAt}</td>
                <td>{item.expiresAt}</td>
                <td>{STATUS_LABEL[item.status]}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>
      <footer className="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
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

export default PeopleQualificationsPage;
