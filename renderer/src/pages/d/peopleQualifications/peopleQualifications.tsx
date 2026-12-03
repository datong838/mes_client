/**
 * D.page.peopleQualifications
 * 页面：人员任职与资格
 *
 * 业务位置：这张表是「派工准入」的依据——排产/派工时要知道这个人
 * 在哪个部门、什么岗位、有没有登记过资格，才能判断能不能上这道工序。
 *
 * 老库事实（服务端 page/peopleQualifications 已核实）：
 *   老库没有资格证表，人员主档 pubygxx 只有 ygdm(工号) / ygxm(姓名) / bmdm(部门) /
 *   zw(职位) / xl(学历)。所以本页用「职位 + 学历」表达任职与资格，
 *   学历为空的人标为「未登记」，提示需要补录——不编造证书编号、发证/到期日期。
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';

/** 人员任职与资格行（对齐服务端 page/peopleQualifications 的真实字段） */
export interface QualificationRecord {
  readonly id: string;
  readonly employeeId: string;
  readonly employeeName: string;
  readonly department: string;
  readonly position: string;
  /** 老库 xl：学历，本页用它承载「资格名称」 */
  readonly qualificationName: string;
  readonly profession: string;
  /** xl 是否有值；false = 资格未登记，需补录 */
  readonly identified: boolean;
}

export interface QualificationQuery {
  readonly keyword?: string;
  readonly page?: number;
  readonly pageSize?: number;
}

export interface QualificationPage {
  readonly items: readonly QualificationRecord[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  /** 本页里未登记的人数 */
  readonly missingQualification: number;
  readonly note?: string;
}

export interface ApiErrorShape {
  readonly code: string;
  readonly message: string;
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

export const PEOPLE_QUALIFICATIONS_API = '/api/tnet/page/peopleQualifications';

export function createPeopleQualificationsApi(http: HttpClientLike): PeopleQualificationsApi {
  return {
    async list(query: QualificationQuery): Promise<QualificationPage> {
      const params: Record<string, string | number | undefined> = {
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      };
      const raw = await http.get<unknown>(PEOPLE_QUALIFICATIONS_API, params);
      return parseQualificationPage(raw);
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function text(raw: Record<string, unknown>, key: string): string {
  const v = raw[key];
  return typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v);
}

export function parseQualificationRecord(raw: unknown): QualificationRecord {
  if (!isRecord(raw)) {
    throw new ApiError('E_BAD_PAYLOAD', '资格记录格式非法');
  }
  const id = text(raw, 'id') || text(raw, 'employeeId');
  if (!id) {
    throw new ApiError('E_BAD_PAYLOAD', '人员记录缺少工号');
  }
  return {
    id,
    employeeId: text(raw, 'employeeId'),
    employeeName: text(raw, 'employeeName') || text(raw, 'personName'),
    department: text(raw, 'department'),
    position: text(raw, 'position'),
    qualificationName: text(raw, 'qualificationName'),
    profession: text(raw, 'profession'),
    identified: raw['identified'] === true,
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
  const items = itemsRaw.map(parseQualificationRecord);
  const total = typeof raw['total'] === 'number' ? raw['total'] : items.length;
  return {
    items,
    total,
    page: typeof raw['page'] === 'number' ? raw['page'] : 1,
    pageSize: typeof raw['pageSize'] === 'number' ? raw['pageSize'] : items.length || 20,
    missingQualification:
      typeof raw['missingQualification'] === 'number'
        ? raw['missingQualification']
        : items.filter((x) => !x.identified).length,
    note: typeof raw['note'] === 'string' ? raw['note'] : undefined,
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
  const keyword = query.keyword?.trim();
  return { keyword: keyword && keyword.length > 0 ? keyword : undefined, page, pageSize };
}

/**
 * 页面入参：优先用调用方给的业务 api；只给了 http 客户端（get/post）时自己拼一层。
 *
 * 为什么要这样：路由层统一注入的是 liveClient（只有 get/post），
 * 直接当 api 用会得到 `api.list is not a function`，页面看起来“接口坏了”，
 * 其实是从没发出过请求。
 */
export interface PeopleQualificationsPageProps {
  readonly api?: PeopleQualificationsApi;
  readonly client?: HttpClientLike;
  readonly http?: HttpClientLike;
}

/** 没有注入客户端时的兜底：相对路径 + 浏览器 fetch（开发走 vite 代理） */
function createFetchClient(): HttpClientLike {
  return {
    async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(params ?? {})) {
        if (v !== undefined) qs.set(k, String(v));
      }
      const res = await fetch(qs.toString() ? `${path}?${qs.toString()}` : path, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new ApiError(`HTTP_${res.status}`, `请求失败(${res.status})`);
      }
      return (await res.json()) as T;
    },
  };
}

export function PeopleQualificationsPage(props: PeopleQualificationsPageProps): JSX.Element {
  const api = React.useMemo<PeopleQualificationsApi>(() => {
    if (props.api && typeof props.api.list === 'function') {
      return props.api;
    }
    return createPeopleQualificationsApi(props.client ?? props.http ?? createFetchClient());
  }, [props.api, props.client, props.http]);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [data, setData] = useState<QualificationPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = validateQuery({ keyword, page, pageSize });
      setData(await api.list(query));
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
  }, [api, keyword, page, pageSize]);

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
        <p className="page-desc">
          派工准入依据：部门 / 岗位 / 学历。老库没有资格证表（无证书编号与有效期），
          学历为空的人标为「未登记」，需要补录后才能作为工序准入凭证。
        </p>
      </header>
      <section className="filters">
        <input
          aria-label="关键字"
          placeholder="工号 / 姓名 / 岗位 / 学历"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {data ? (
          <span className="filters__meta" data-testid="qualification-meta">
            共 {data.total} 人 · 本页未登记 {data.missingQualification} 人
          </span>
        ) : null}
      </section>
      {error ? (
        <div className="error" role="alert">
          {error}
        </div>
      ) : null}
      <table className="qualification-table">
        <thead>
          <tr>
            <th>工号</th>
            <th>姓名</th>
            <th>部门</th>
            <th>岗位</th>
            <th>学历</th>
            <th>专业</th>
            <th>资格登记</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id}>
                <td>{item.employeeId || '—'}</td>
                <td>{item.employeeName || '—'}</td>
                <td>{item.department || '—'}</td>
                <td>{item.position || '—'}</td>
                <td>{item.qualificationName || '—'}</td>
                <td>{item.profession || '—'}</td>
                <td>{item.identified ? '已登记' : <span className="tag-warn">未登记</span>}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={7}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>
      <footer className="pager">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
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
