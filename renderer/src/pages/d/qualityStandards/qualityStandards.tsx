import * as React from 'react';

export const QUALITY_STANDARDS_ENDPOINT = '/api/tnet/page/qualityStandards';
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 200;

export type QualityStandardStatus = 'active' | 'inactive';

export interface QualityStandardRow {
  id: string;
  code: string;
  name: string;
  category: string;
  inspectionType: string;
  samplingPlan: string;
  aql: string;
  status: QualityStandardStatus;
  updatedAt: string;
}

export interface QualityStandardsQuery {
  keyword?: string;
  category?: string;
  inspectionType?: string;
  page: number;
  pageSize: number;
}

export interface QualityStandardsPage {
  items: QualityStandardRow[];
  total: number;
  page: number;
  pageSize: number;
}

export type ApiErrorCode = 'E_INVALID_QUERY' | 'E_NETWORK' | 'E_BAD_RESPONSE';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ApiError };

const INSPECTION_TYPE_LABELS: Record<string, string> = {
  incoming: '来料检验',
  process: '过程检验',
  final: '出货检验',
};

function fail<T>(code: ApiErrorCode, message: string): Result<T> {
  return { ok: false, error: { code, message } };
}

function readOptionalString(value: unknown, field: string, maxLength: number): Result<string | undefined> {
  if (value === undefined || value === null) {
    return { ok: true, value: undefined };
  }
  if (typeof value !== 'string') {
    return fail('E_INVALID_QUERY', `${field} 必须是字符串`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    return fail('E_INVALID_QUERY', `${field} 长度不能超过 ${maxLength}`);
  }
  return { ok: true, value: trimmed.length === 0 ? undefined : trimmed };
}

export function validateQuery(input: unknown): Result<QualityStandardsQuery> {
  if (typeof input !== 'object' || input === null) {
    return fail('E_INVALID_QUERY', '查询参数必须是对象');
  }
  const raw = input as Record<string, unknown>;

  const page = raw.page === undefined || raw.page === null ? 1 : raw.page;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    return fail('E_INVALID_QUERY', 'page 必须是大于等于 1 的整数');
  }

  const pageSize = raw.pageSize === undefined || raw.pageSize === null ? DEFAULT_PAGE_SIZE : raw.pageSize;
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    return fail('E_INVALID_QUERY', `pageSize 必须是 1 到 ${MAX_PAGE_SIZE} 之间的整数`);
  }

  const keywordRes = readOptionalString(raw.keyword, 'keyword', 64);
  if (!keywordRes.ok) {
    return keywordRes;
  }
  const categoryRes = readOptionalString(raw.category, 'category', 64);
  if (!categoryRes.ok) {
    return categoryRes;
  }
  const inspectionTypeRes = readOptionalString(raw.inspectionType, 'inspectionType', 32);
  if (!inspectionTypeRes.ok) {
    return inspectionTypeRes;
  }

  return {
    ok: true,
    value: {
      keyword: keywordRes.value,
      category: categoryRes.value,
      inspectionType: inspectionTypeRes.value,
      page,
      pageSize,
    },
  };
}

export function buildQueryString(query: QualityStandardsQuery): string {
  const params = new URLSearchParams();
  params.set('page', String(query.page));
  params.set('pageSize', String(query.pageSize));
  if (query.keyword !== undefined) {
    params.set('keyword', query.keyword);
  }
  if (query.category !== undefined) {
    params.set('category', query.category);
  }
  if (query.inspectionType !== undefined) {
    params.set('inspectionType', query.inspectionType);
  }
  return params.toString();
}

function readRequiredString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function readFallbackString(value: unknown, fallback: string): string {
  const parsed = readRequiredString(value);
  return parsed === null ? fallback : parsed;
}

function normalizeRow(input: unknown): QualityStandardRow | null {
  if (typeof input !== 'object' || input === null) {
    return null;
  }
  const raw = input as Record<string, unknown>;
  const id = readRequiredString(raw.id);
  const code = readRequiredString(raw.code);
  const name = readRequiredString(raw.name);
  if (id === null || code === null || name === null) {
    return null;
  }
  return {
    id,
    code,
    name,
    category: readFallbackString(raw.category, '未分类'),
    inspectionType: readFallbackString(raw.inspectionType, 'incoming'),
    samplingPlan: readFallbackString(raw.samplingPlan, '-'),
    aql: readFallbackString(raw.aql, '-'),
    status: raw.status === 'inactive' ? 'inactive' : 'active',
    updatedAt: readFallbackString(raw.updatedAt, ''),
  };
}

export function normalizePage(payload: unknown): Result<QualityStandardsPage> {
  if (typeof payload !== 'object' || payload === null) {
    return fail('E_BAD_RESPONSE', '接口响应必须是对象');
  }
  const raw = payload as Record<string, unknown>;
  const itemsRaw = Array.isArray(raw.items) ? raw.items : Array.isArray(raw.rows) ? raw.rows : null;
  if (itemsRaw === null) {
    return fail('E_BAD_RESPONSE', '接口响应缺少 items 数组');
  }
  const items: QualityStandardRow[] = [];
  for (let index = 0; index < itemsRaw.length; index += 1) {
    const row = normalizeRow(itemsRaw[index]);
    if (row === null) {
      return fail('E_BAD_RESPONSE', `接口响应第 ${index + 1} 行数据结构非法`);
    }
    items.push(row);
  }
  const total =
    typeof raw.total === 'number' && Number.isFinite(raw.total) && raw.total >= 0 ? Math.trunc(raw.total) : items.length;
  const page = typeof raw.page === 'number' && raw.page >= 1 ? Math.trunc(raw.page) : 1;
  const pageSize =
    typeof raw.pageSize === 'number' && raw.pageSize >= 1 ? Math.trunc(raw.pageSize) : items.length || DEFAULT_PAGE_SIZE;
  return { ok: true, value: { items, total, page, pageSize } };
}

export type QualityStandardsRequest = (url: string) => Promise<unknown>;

export async function defaultRequest(url: string): Promise<unknown> {
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return (await response.json()) as unknown;
}

export interface QualityStandardsLoader {
  load(input: unknown): Promise<Result<QualityStandardsPage>>;
  pendingCount(): number;
}

export interface QualityStandardsLoaderOptions {
  endpoint?: string;
  request?: QualityStandardsRequest;
}

export function createQualityStandardsLoader(options: QualityStandardsLoaderOptions = {}): QualityStandardsLoader {
  const endpoint = options.endpoint ?? QUALITY_STANDARDS_ENDPOINT;
  const request = options.request ?? defaultRequest;
  const inFlight = new Map<string, Promise<Result<QualityStandardsPage>>>();

  return {
    async load(input: unknown): Promise<Result<QualityStandardsPage>> {
      const validated = validateQuery(input);
      if (!validated.ok) {
        return validated;
      }
      const url = `${endpoint}?${buildQueryString(validated.value)}`;
      const existing = inFlight.get(url);
      if (existing !== undefined) {
        return await existing;
      }
      const pending = (async (): Promise<Result<QualityStandardsPage>> => {
        try {
          const payload = await request(url);
          return normalizePage(payload);
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : String(cause);
          return { ok: false, error: { code: 'E_NETWORK', message } };
        }
      })();
      inFlight.set(url, pending);
      try {
        return await pending;
      } finally {
        if (inFlight.get(url) === pending) {
          inFlight.delete(url);
        }
      }
    },
    pendingCount(): number {
      return inFlight.size;
    },
  };
}

export interface QualityStandardsPageProps {
  loader?: QualityStandardsLoader;
  initialKeyword?: string;
  initialInspectionType?: string;
}

export function QualityStandardsPage(props: QualityStandardsPageProps): React.ReactElement {
  const loader = React.useMemo<QualityStandardsLoader>(
    () => props.loader ?? createQualityStandardsLoader(),
    [props.loader],
  );
  const [keyword, setKeyword] = React.useState<string>(props.initialKeyword ?? '');
  const [inspectionType, setInspectionType] = React.useState<string>(props.initialInspectionType ?? '');
  const [page, setPage] = React.useState<number>(1);
  const [data, setData] = React.useState<QualityStandardsPage | null>(null);
  const [error, setError] = React.useState<ApiError | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const seqRef = React.useRef<number>(0);

  const loadPage = React.useCallback(
    async (targetPage: number): Promise<void> => {
      const seq = seqRef.current + 1;
      seqRef.current = seq;
      setLoading(true);
      const trimmedKeyword = keyword.trim();
      const result = await loader.load({
        keyword: trimmedKeyword === '' ? undefined : trimmedKeyword,
        inspectionType: inspectionType === '' ? undefined : inspectionType,
        page: targetPage,
        pageSize: DEFAULT_PAGE_SIZE,
      });
      if (seqRef.current !== seq) {
        return;
      }
      setLoading(false);
      if (result.ok) {
        setData(result.value);
        setError(null);
      } else {
        setError(result.error);
      }
    },
    [loader, keyword, inspectionType],
  );

  React.useEffect(() => {
    void loadPage(page);
  }, [loadPage, page]);

  const handleSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      if (page === 1) {
        void loadPage(1);
      } else {
        setPage(1);
      }
    },
    [loadPage, page],
  );

  const rows = data === null ? [] : data.items;
  const total = data === null ? 0 : data.total;
  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE));

  return (
    <section className="page-quality-standards" data-testid="page-quality-standards">
      <header className="page-header">
        <h1>来料检验标准</h1>
        <p className="page-subtitle">查看来料检验（IQC）标准、抽样方案与 AQL 配置</p>
      </header>

      <form className="page-filters" onSubmit={handleSubmit}>
        <label className="page-filter">
          关键字
          <input
            value={keyword}
            maxLength={64}
            placeholder="标准编号 / 名称"
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <label className="page-filter">
          检验类型
          <select value={inspectionType} onChange={(event) => setInspectionType(event.target.value)}>
            <option value="">全部</option>
            <option value="incoming">来料检验</option>
            <option value="process">过程检验</option>
            <option value="final">出货检验</option>
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error !== null ? (
        <div className="page-error" role="alert" data-error-code={error.code}>
          加载失败（{error.code}）：{error.message}
        </div>
      ) : null}

      <table className="page-table">
        <thead>
          <tr>
            <th>标准编号</th>
            <th>标准名称</th>
            <th>物料类别</th>
            <th>检验类型</th>
            <th>抽样方案</th>
            <th>AQL</th>
            <th>状态</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8}>{loading ? '加载中…' : '暂无检验标准'}</td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} data-status={row.status}>
                <td>{row.code}</td>
                <td>{row.name}</td>
                <td>{row.category}</td>
                <td>{INSPECTION_TYPE_LABELS[row.inspectionType] ?? row.inspectionType}</td>
                <td>{row.samplingPlan}</td>
                <td>{row.aql}</td>
                <td>{row.status === 'active' ? '启用' : '停用'}</td>
                <td>{row.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="page-pager">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((prev) => Math.max(1, prev - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
        >
          下一页
        </button>
      </footer>
    </section>
  );
}

export default QualityStandardsPage;
