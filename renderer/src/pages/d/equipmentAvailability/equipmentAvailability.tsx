import React from 'react';

export interface EquipmentAvailabilityItem {
  equipmentId: string;
  equipmentName: string;
  lineCode: string;
  status: 'RUNNING' | 'IDLE' | 'MAINTENANCE' | 'FAULT';
  availabilityRate: number;
  updatedAt: string;
}

export interface EquipmentAvailabilityQuery {
  lineCode?: string;
  status?: EquipmentAvailabilityItem['status'];
  page: number;
  pageSize: number;
}

export interface EquipmentAvailabilityPage {
  items: EquipmentAvailabilityItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export const EQUIPMENT_AVAILABILITY_ENDPOINT = '/api/tnet/page/equipmentAvailability';

export const ERROR_CODES = {
  INVALID_QUERY: 'INVALID_QUERY',
  INVALID_PAGE: 'INVALID_PAGE',
  INVALID_PAGE_SIZE: 'INVALID_PAGE_SIZE',
  INVALID_STATUS: 'INVALID_STATUS',
  FETCH_FAILED: 'FETCH_FAILED',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class EquipmentAvailabilityError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'EquipmentAvailabilityError';
    this.code = code;
  }
}

const VALID_STATUSES: ReadonlyArray<EquipmentAvailabilityItem['status']> = [
  'RUNNING',
  'IDLE',
  'MAINTENANCE',
  'FAULT',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStatus(value: unknown): value is EquipmentAvailabilityItem['status'] {
  return typeof value === 'string' && (VALID_STATUSES as ReadonlyArray<string>).includes(value);
}

export function validateQuery(input: unknown): EquipmentAvailabilityQuery {
  if (!isRecord(input)) {
    throw new EquipmentAvailabilityError(ERROR_CODES.INVALID_QUERY, 'query must be an object');
  }

  const rawPage = input.page;
  const rawPageSize = input.pageSize;

  if (typeof rawPage !== 'number' || !Number.isInteger(rawPage) || rawPage < 1) {
    throw new EquipmentAvailabilityError(ERROR_CODES.INVALID_PAGE, 'page must be a positive integer');
  }
  if (typeof rawPageSize !== 'number' || !Number.isInteger(rawPageSize) || rawPageSize < 1 || rawPageSize > 200) {
    throw new EquipmentAvailabilityError(
      ERROR_CODES.INVALID_PAGE_SIZE,
      'pageSize must be an integer between 1 and 200',
    );
  }

  const result: EquipmentAvailabilityQuery = {
    page: rawPage,
    pageSize: rawPageSize,
  };

  const rawLineCode = input.lineCode;
  if (rawLineCode !== undefined && rawLineCode !== null) {
    if (typeof rawLineCode !== 'string') {
      throw new EquipmentAvailabilityError(ERROR_CODES.INVALID_QUERY, 'lineCode must be a string');
    }
    const trimmed = rawLineCode.trim();
    if (trimmed.length > 0) {
      result.lineCode = trimmed;
    }
  }

  const rawStatus = input.status;
  if (rawStatus !== undefined && rawStatus !== null) {
    if (!isStatus(rawStatus)) {
      throw new EquipmentAvailabilityError(ERROR_CODES.INVALID_STATUS, 'status is not a valid value');
    }
    result.status = rawStatus;
  }

  return result;
}

export function buildRequestKey(query: EquipmentAvailabilityQuery): string {
  const lineCode = query.lineCode ?? '';
  const status = query.status ?? '';
  return `${lineCode}|${status}|${query.page}|${query.pageSize}`;
}

export interface AvailabilityService {
  fetchAvailability(query: EquipmentAvailabilityQuery): Promise<EquipmentAvailabilityPage>;
}

function isAvailabilityItem(value: unknown): value is EquipmentAvailabilityItem {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.equipmentId === 'string' &&
    typeof value.equipmentName === 'string' &&
    typeof value.lineCode === 'string' &&
    isStatus(value.status) &&
    typeof value.availabilityRate === 'number' &&
    typeof value.updatedAt === 'string'
  );
}

function parsePage(raw: unknown, query: EquipmentAvailabilityQuery): EquipmentAvailabilityPage {
  if (!isRecord(raw)) {
    throw new EquipmentAvailabilityError(ERROR_CODES.INVALID_RESPONSE, 'response is not an object');
  }
  const rawItems = raw.items;
  if (!Array.isArray(rawItems)) {
    throw new EquipmentAvailabilityError(ERROR_CODES.INVALID_RESPONSE, 'response.items is not an array');
  }
  const items: EquipmentAvailabilityItem[] = [];
  for (const entry of rawItems) {
    if (!isAvailabilityItem(entry)) {
      throw new EquipmentAvailabilityError(ERROR_CODES.INVALID_RESPONSE, 'response contains invalid item');
    }
    items.push(entry);
  }
  const total = typeof raw.total === 'number' ? raw.total : items.length;
  const page = typeof raw.page === 'number' ? raw.page : query.page;
  const pageSize = typeof raw.pageSize === 'number' ? raw.pageSize : query.pageSize;
  return { items, total, page, pageSize };
}

export function createAvailabilityService(client: ApiClientLike): AvailabilityService {
  return {
    async fetchAvailability(query: EquipmentAvailabilityQuery): Promise<EquipmentAvailabilityPage> {
      const validated = validateQuery(query);
      const params: Record<string, unknown> = {
        page: validated.page,
        pageSize: validated.pageSize,
      };
      if (validated.lineCode !== undefined) {
        params.lineCode = validated.lineCode;
      }
      if (validated.status !== undefined) {
        params.status = validated.status;
      }
      let raw: unknown;
      try {
        raw = await client.get<unknown>(EQUIPMENT_AVAILABILITY_ENDPOINT, params);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'failed to fetch availability';
        throw new EquipmentAvailabilityError(ERROR_CODES.FETCH_FAILED, message);
      }
      return parsePage(raw, validated);
    },
  };
}

export interface EquipmentAvailabilityPageProps {
  client: ApiClientLike;
  initialQuery?: Partial<EquipmentAvailabilityQuery>;
}

const STATUS_LABELS: Record<EquipmentAvailabilityItem['status'], string> = {
  RUNNING: '运行',
  IDLE: '空闲',
  MAINTENANCE: '维护',
  FAULT: '故障',
};

function formatRate(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

export function EquipmentAvailabilityPage(props: EquipmentAvailabilityPageProps): React.ReactElement {
  const { client, initialQuery } = props;
  const [query, setQuery] = React.useState<EquipmentAvailabilityQuery>(() => ({
    page: initialQuery?.page ?? 1,
    pageSize: initialQuery?.pageSize ?? 20,
    lineCode: initialQuery?.lineCode,
    status: initialQuery?.status,
  }));
  const [data, setData] = React.useState<EquipmentAvailabilityPage | null>(null);
  const [error, setError] = React.useState<ApiErrorShape | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const requestKey = buildRequestKey(query);

  React.useEffect(() => {
    let cancelled = false;
    const service = createAvailabilityService(client);
    setLoading(true);
    setError(null);
    service
      .fetchAvailability(query)
      .then((page) => {
        if (!cancelled) {
          setData(page);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        if (err instanceof EquipmentAvailabilityError) {
          setError({ code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : 'unknown error';
          setError({ code: ERROR_CODES.FETCH_FAILED, message });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, requestKey]);

  const handleStatusChange = (event: React.ChangeEvent<HTMLSelectElement>): void => {
    const value = event.target.value;
    setQuery((prev) => {
      const next: EquipmentAvailabilityQuery = { ...prev, page: 1 };
      if (value === '') {
        delete next.status;
      } else if (isStatus(value)) {
        next.status = value;
      }
      return next;
    });
  };

  const handleLineCodeChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const value = event.target.value;
    setQuery((prev) => {
      const next: EquipmentAvailabilityQuery = { ...prev, page: 1 };
      if (value.trim() === '') {
        delete next.lineCode;
      } else {
        next.lineCode = value.trim();
      }
      return next;
    });
  };

  const handlePrev = (): void => {
    setQuery((prev) => (prev.page > 1 ? { ...prev, page: prev.page - 1 } : prev));
  };

  const handleNext = (): void => {
    setQuery((prev) => {
      if (data !== null && prev.page * prev.pageSize >= data.total) {
        return prev;
      }
      return { ...prev, page: prev.page + 1 };
    });
  };

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <div className="equipment-availability-page" data-testid="equipment-availability-page">
      <header className="equipment-availability-header">
        <h1>设备可用率</h1>
      </header>
      <section className="equipment-availability-filters">
        <label>
          产线
          <input
            type="text"
            value={query.lineCode ?? ''}
            onChange={handleLineCodeChange}
            placeholder="lineCode"
            data-testid="line-code-input"
          />
        </label>
        <label>
          状态
          <select value={query.status ?? ''} onChange={handleStatusChange} data-testid="status-select">
            <option value="">全部</option>
            {VALID_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
      </section>
      {loading ? <div data-testid="loading">加载中…</div> : null}
      {error !== null ? (
        <div className="equipment-availability-error" data-testid="error">
          [{error.code}] {error.message}
        </div>
      ) : null}
      <table className="equipment-availability-table">
        <thead>
          <tr>
            <th>设备编号</th>
            <th>设备名称</th>
            <th>产线</th>
            <th>状态</th>
            <th>可用率</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="empty">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.equipmentId} data-testid={`row-${item.equipmentId}`}>
                <td>{item.equipmentId}</td>
                <td>{item.equipmentName}</td>
                <td>{item.lineCode}</td>
                <td>{STATUS_LABELS[item.status]}</td>
                <td>{formatRate(item.availabilityRate)}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <footer className="equipment-availability-pager">
        <button type="button" onClick={handlePrev} disabled={query.page <= 1} data-testid="prev">
          上一页
        </button>
        <span data-testid="page-info">
          第 {query.page} 页 / 共 {total} 条
        </span>
        <button
          type="button"
          onClick={handleNext}
          disabled={data !== null && query.page * query.pageSize >= total}
          data-testid="next"
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default EquipmentAvailabilityPage;
