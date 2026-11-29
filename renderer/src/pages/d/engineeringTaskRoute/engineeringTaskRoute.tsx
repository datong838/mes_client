import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface EngineeringTaskRouteItem {
  id: string;
  taskNo: string;
  customerProject: string;
  productSpec: string;
  processMaterial: string;
  routeName: string;
  status: 'draft' | 'released' | 'archived';
  updatedAt: string;
}

export interface EngineeringTaskRouteListResult {
  items: EngineeringTaskRouteItem[];
  total: number;
}

export interface EngineeringTaskRouteQuery {
  keyword?: string;
  status?: EngineeringTaskRouteItem['status'];
  page?: number;
  pageSize?: number;
}

export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export type EngineeringTaskRouteErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'EMPTY_RESULT';

export class EngineeringTaskRouteError extends Error {
  readonly code: EngineeringTaskRouteErrorCode;

  constructor(code: EngineeringTaskRouteErrorCode, message: string) {
    super(message);
    this.name = 'EngineeringTaskRouteError';
    this.code = code;
  }
}

const STATUS_VALUES: ReadonlyArray<EngineeringTaskRouteItem['status']> = [
  'draft',
  'released',
  'archived',
];

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

export function validateQuery(query: EngineeringTaskRouteQuery): EngineeringTaskRouteQuery {
  const normalized: EngineeringTaskRouteQuery = {};

  if (query.keyword !== undefined) {
    if (typeof query.keyword !== 'string') {
      throw new EngineeringTaskRouteError('INVALID_QUERY', 'keyword must be a string');
    }
    const trimmed = query.keyword.trim();
    if (trimmed.length > 100) {
      throw new EngineeringTaskRouteError('INVALID_QUERY', 'keyword length must be <= 100');
    }
    if (trimmed.length > 0) {
      normalized.keyword = trimmed;
    }
  }

  if (query.status !== undefined) {
    if (!STATUS_VALUES.includes(query.status)) {
      throw new EngineeringTaskRouteError('INVALID_QUERY', `invalid status: ${String(query.status)}`);
    }
    normalized.status = query.status;
  }

  const page = query.page === undefined ? 1 : query.page;
  if (!Number.isInteger(page) || page < 1) {
    throw new EngineeringTaskRouteError('INVALID_QUERY', 'page must be a positive integer');
  }
  normalized.page = page;

  const pageSize = query.pageSize === undefined ? DEFAULT_PAGE_SIZE : query.pageSize;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new EngineeringTaskRouteError(
      'INVALID_QUERY',
      `pageSize must be an integer between 1 and ${MAX_PAGE_SIZE}`,
    );
  }
  normalized.pageSize = pageSize;

  return normalized;
}

export function validateListResult(result: unknown): EngineeringTaskRouteListResult {
  if (result === null || typeof result !== 'object') {
    throw new EngineeringTaskRouteError('EMPTY_RESULT', 'invalid response payload');
  }
  const payload = result as Partial<EngineeringTaskRouteListResult>;
  if (!Array.isArray(payload.items)) {
    throw new EngineeringTaskRouteError('EMPTY_RESULT', 'response items must be an array');
  }
  if (typeof payload.total !== 'number' || !Number.isFinite(payload.total)) {
    throw new EngineeringTaskRouteError('EMPTY_RESULT', 'response total must be a number');
  }
  const items: EngineeringTaskRouteItem[] = payload.items.map((raw, index) => {
    if (raw === null || typeof raw !== 'object') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}] is not an object`);
    }
    const item = raw as Partial<EngineeringTaskRouteItem>;
    if (typeof item.id !== 'string' || item.id.length === 0) {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].id is invalid`);
    }
    if (typeof item.taskNo !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].taskNo is invalid`);
    }
    if (typeof item.customerProject !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].customerProject is invalid`);
    }
    if (typeof item.productSpec !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].productSpec is invalid`);
    }
    if (typeof item.processMaterial !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].processMaterial is invalid`);
    }
    if (typeof item.routeName !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].routeName is invalid`);
    }
    if (item.status === undefined || !STATUS_VALUES.includes(item.status)) {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].status is invalid`);
    }
    if (typeof item.updatedAt !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].updatedAt is invalid`);
    }
    return {
      id: item.id,
      taskNo: item.taskNo,
      customerProject: item.customerProject,
      productSpec: item.productSpec,
      processMaterial: item.processMaterial,
      routeName: item.routeName,
      status: item.status,
      updatedAt: item.updatedAt,
    };
  });
  return { items, total: payload.total };
}

export async function fetchEngineeringTaskRoutes(
  client: ApiClientLike,
  query: EngineeringTaskRouteQuery,
): Promise<EngineeringTaskRouteListResult> {
  const normalized = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>('/api/d/page/engineeringTaskRoute', {
      keyword: normalized.keyword,
      status: normalized.status,
      page: normalized.page,
      pageSize: normalized.pageSize,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown network failure';
    throw new EngineeringTaskRouteError('NETWORK_ERROR', message);
  }
  return validateListResult(raw);
}

export interface EngineeringTaskRoutePageProps {
  client: ApiClientLike;
}

export function EngineeringTaskRoutePage(props: EngineeringTaskRoutePageProps): JSX.Element {
  const { client } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<EngineeringTaskRouteItem['status'] | ''>('');
  const [items, setItems] = useState<EngineeringTaskRouteItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchEngineeringTaskRoutes(client, {
        keyword: keyword.length > 0 ? keyword : undefined,
        status: status === '' ? undefined : status,
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      if (err instanceof EngineeringTaskRouteError) {
        setError(`${err.code}: ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : 'unknown error');
      }
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const statusOptions = useMemo(
    () => [
      { value: '', label: '全部状态' },
      { value: 'draft', label: '草稿' },
      { value: 'released', label: '已发布' },
      { value: 'archived', label: '已归档' },
    ],
    [],
  );

  return (
    <div className="engineering-task-route-page" data-testid="engineering-task-route-page">
      <header className="engineering-task-route-page__header">
        <h1>客户工程 / 产品规格 / 工艺用料</h1>
        <p className="engineering-task-route-page__subtitle">
          工程任务路线（TNET · page · engineeringTaskRoute）
        </p>
      </header>

      <section className="engineering-task-route-page__filters">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="任务号 / 客户工程 / 产品规格"
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as EngineeringTaskRouteItem['status'] | '')
            }
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error.length > 0 ? (
        <div className="engineering-task-route-page__error" role="alert">
          {error}
        </div>
      ) : null}

      <section className="engineering-task-route-page__table">
        <table>
          <thead>
            <tr>
              <th>任务号</th>
              <th>客户工程</th>
              <th>产品规格</th>
              <th>工艺用料</th>
              <th>路线</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7}>{loading ? '加载中…' : '暂无数据'}</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td>{item.taskNo}</td>
                  <td>{item.customerProject}</td>
                  <td>{item.productSpec}</td>
                  <td>{item.processMaterial}</td>
                  <td>{item.routeName}</td>
                  <td>{item.status}</td>
                  <td>{item.updatedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <footer className="engineering-task-route-page__footer">共 {total} 条</footer>
      </section>
    </div>
  );
}

export default EngineeringTaskRoutePage;
