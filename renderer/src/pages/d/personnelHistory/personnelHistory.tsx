import React from 'react';

export interface PersonnelHistoryRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  positionCode: string;
  positionName: string;
  departmentName: string;
  qualificationCode: string;
  qualificationName: string;
  qualificationLevel: string;
  startDate: string;
  endDate: string | null;
  status: 'ACTIVE' | 'EXPIRED' | 'PENDING' | 'REVOKED';
  remark?: string;
}

export interface PersonnelHistoryQuery {
  keyword?: string;
  status?: PersonnelHistoryRecord['status'] | '';
  page?: number;
  pageSize?: number;
}

export interface PersonnelHistoryPage {
  items: PersonnelHistoryRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class PersonnelHistoryApiError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PersonnelHistoryApiError';
    this.code = code;
  }
}

export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const PERSONNEL_HISTORY_ENDPOINT = '/api/tnet/page/personnelHistory';

const STATUS_VALUES: ReadonlyArray<PersonnelHistoryRecord['status']> = [
  'ACTIVE',
  'EXPIRED',
  'PENDING',
  'REVOKED',
];

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

export function validateQuery(input: PersonnelHistoryQuery): PersonnelHistoryQuery {
  if (input == null || typeof input !== 'object') {
    throw new PersonnelHistoryApiError('INVALID_QUERY', '查询参数必须是对象');
  }

  const result: PersonnelHistoryQuery = {};

  if (input.keyword !== undefined && input.keyword !== null) {
    if (typeof input.keyword !== 'string') {
      throw new PersonnelHistoryApiError('INVALID_KEYWORD', 'keyword 必须是字符串');
    }
    const trimmed = input.keyword.trim();
    if (trimmed.length > 100) {
      throw new PersonnelHistoryApiError('INVALID_KEYWORD', 'keyword 长度不能超过 100');
    }
    if (trimmed.length > 0) {
      result.keyword = trimmed;
    }
  }

  if (input.status !== undefined && input.status !== null && input.status !== '') {
    if (typeof input.status !== 'string' || !STATUS_VALUES.includes(input.status)) {
      throw new PersonnelHistoryApiError('INVALID_STATUS', 'status 取值非法');
    }
    result.status = input.status;
  }

  if (input.page !== undefined && input.page !== null) {
    if (typeof input.page !== 'number' || !Number.isInteger(input.page) || input.page < 1) {
      throw new PersonnelHistoryApiError('INVALID_PAGE', 'page 必须是大于 0 的整数');
    }
    result.page = input.page;
  } else {
    result.page = DEFAULT_PAGE;
  }

  if (input.pageSize !== undefined && input.pageSize !== null) {
    if (
      typeof input.pageSize !== 'number' ||
      !Number.isInteger(input.pageSize) ||
      input.pageSize < 1 ||
      input.pageSize > MAX_PAGE_SIZE
    ) {
      throw new PersonnelHistoryApiError(
        'INVALID_PAGE_SIZE',
        `pageSize 必须是 1 到 ${MAX_PAGE_SIZE} 之间的整数`,
      );
    }
    result.pageSize = input.pageSize;
  } else {
    result.pageSize = DEFAULT_PAGE_SIZE;
  }

  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', `字段 ${field} 必须是字符串`);
  }
  return value;
}

function asOptionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  return asString(value, field);
}

function asNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', `字段 ${field} 必须是数字`);
  }
  return value;
}

function normalizeStatus(value: unknown): PersonnelHistoryRecord['status'] {
  if (typeof value !== 'string' || !STATUS_VALUES.includes(value as PersonnelHistoryRecord['status'])) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '字段 status 取值非法');
  }
  return value as PersonnelHistoryRecord['status'];
}

function normalizeRecord(raw: unknown): PersonnelHistoryRecord {
  if (!isRecord(raw)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '记录必须是对象');
  }
  const endDateRaw = raw.endDate;
  let endDate: string | null;
  if (endDateRaw === undefined || endDateRaw === null) {
    endDate = null;
  } else {
    endDate = asString(endDateRaw, 'endDate');
  }
  const record: PersonnelHistoryRecord = {
    id: asString(raw.id, 'id'),
    employeeId: asString(raw.employeeId, 'employeeId'),
    employeeName: asString(raw.employeeName, 'employeeName'),
    positionCode: asString(raw.positionCode, 'positionCode'),
    positionName: asString(raw.positionName, 'positionName'),
    departmentName: asString(raw.departmentName, 'departmentName'),
    qualificationCode: asString(raw.qualificationCode, 'qualificationCode'),
    qualificationName: asString(raw.qualificationName, 'qualificationName'),
    qualificationLevel: asString(raw.qualificationLevel, 'qualificationLevel'),
    startDate: asString(raw.startDate, 'startDate'),
    endDate,
    status: normalizeStatus(raw.status),
  };
  const remark = asOptionalString(raw.remark, 'remark');
  if (remark !== undefined) {
    record.remark = remark;
  }
  return record;
}

export function normalizePage(raw: unknown): PersonnelHistoryPage {
  if (!isRecord(raw)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '响应必须是对象');
  }
  const itemsRaw = raw.items;
  if (!Array.isArray(itemsRaw)) {
    throw new PersonnelHistoryApiError('INVALID_RESPONSE', '字段 items 必须是数组');
  }
  const items = itemsRaw.map((item) => normalizeRecord(item));
  return {
    items,
    total: asNumber(raw.total, 'total'),
    page: asNumber(raw.page, 'page'),
    pageSize: asNumber(raw.pageSize, 'pageSize'),
  };
}

export async function fetchPersonnelHistory(
  client: TypedHttpClient,
  query: PersonnelHistoryQuery,
): Promise<PersonnelHistoryPage> {
  if (client == null || typeof client.get !== 'function') {
    throw new PersonnelHistoryApiError('INVALID_CLIENT', 'HTTP 客户端不可用');
  }
  const validated = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: validated.page,
    pageSize: validated.pageSize,
  };
  if (validated.keyword !== undefined) {
    params.keyword = validated.keyword;
  }
  if (validated.status !== undefined) {
    params.status = validated.status;
  }
  let raw: unknown;
  try {
    raw = await client.get<unknown>(PERSONNEL_HISTORY_ENDPOINT, params);
  } catch (err) {
    if (err instanceof PersonnelHistoryApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : '请求失败';
    throw new PersonnelHistoryApiError('NETWORK_ERROR', message);
  }
  return normalizePage(raw);
}

export interface PersonnelHistoryPageProps {
  client: TypedHttpClient;
}

const STATUS_LABEL: Record<PersonnelHistoryRecord['status'], string> = {
  ACTIVE: '在任',
  EXPIRED: '已过期',
  PENDING: '待生效',
  REVOKED: '已撤销',
};

const STATUS_OPTIONS: ReadonlyArray<{ value: PersonnelHistoryQuery['status']; label: string }> = [
  { value: '', label: '全部状态' },
  { value: 'ACTIVE', label: '在任' },
  { value: 'EXPIRED', label: '已过期' },
  { value: 'PENDING', label: '待生效' },
  { value: 'REVOKED', label: '已撤销' },
];

export function PersonnelHistoryPageView(props: PersonnelHistoryPageProps): JSX.Element {
  const { client } = props;
  const [keyword, setKeyword] = React.useState<string>('');
  const [status, setStatus] = React.useState<PersonnelHistoryQuery['status']>('');
  const [page, setPage] = React.useState<number>(DEFAULT_PAGE);
  const [pageSize] = React.useState<number>(DEFAULT_PAGE_SIZE);
  const [data, setData] = React.useState<PersonnelHistoryPage | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<ApiErrorShape | null>(null);

  const load = React.useCallback(
    async (nextPage: number): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const query: PersonnelHistoryQuery = {
          keyword: keyword.trim(),
          status,
          page: nextPage,
          pageSize,
        };
        const result = await fetchPersonnelHistory(client, query);
        setData(result);
        setPage(result.page);
      } catch (err) {
        if (err instanceof PersonnelHistoryApiError) {
          setError({ code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : '加载失败';
          setError({ code: 'UNKNOWN_ERROR', message });
        }
      } finally {
        setLoading(false);
      }
    },
    [client, keyword, status, pageSize],
  );

  React.useEffect(() => {
    void load(DEFAULT_PAGE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = data ? data.total : 0;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="personnel-history-page" data-testid="personnel-history-page">
      <header className="personnel-history-header">
        <h1>任职与岗位资格</h1>
      </header>

      <section className="personnel-history-filters">
        <input
          type="text"
          placeholder="员工姓名 / 工号 / 岗位"
          value={keyword}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setKeyword(e.target.value)}
          data-testid="filter-keyword"
        />
        <select
          value={status === undefined ? '' : status}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            setStatus(e.target.value as PersonnelHistoryQuery['status'])
          }
          data-testid="filter-status"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.label} value={opt.value === undefined ? '' : opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            void load(DEFAULT_PAGE);
          }}
          disabled={loading}
          data-testid="btn-search"
        >
          查询
        </button>
      </section>

      {error ? (
        <div className="personnel-history-error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? (
        <div className="personnel-history-loading" data-testid="loading">
          加载中…
        </div>
      ) : null}

      <table className="personnel-history-table" data-testid="history-table">
        <thead>
          <tr>
            <th>员工</th>
            <th>工号</th>
            <th>部门</th>
            <th>岗位</th>
            <th>资格</th>
            <th>等级</th>
            <th>生效日期</th>
            <th>失效日期</th>
            <th>状态</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.employeeName}</td>
                <td>{item.employeeId}</td>
                <td>{item.departmentName}</td>
                <td>
                  {item.positionName}（{item.positionCode}）
                </td>
                <td>
                  {item.qualificationName}（{item.qualificationCode}）
                </td>
                <td>{item.qualificationLevel}</td>
                <td>{item.startDate}</td>
                <td>{item.endDate === null ? '—' : item.endDate}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.remark === undefined ? '—' : item.remark}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={10} data-testid="empty-row">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="personnel-history-pager">
        <span data-testid="total-count">共 {total} 条</span>
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => {
            void load(page - 1);
          }}
          data-testid="btn-prev"
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => {
            void load(page + 1);
          }}
          data-testid="btn-next"
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default PersonnelHistoryPageView;
