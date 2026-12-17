import * as React from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface ResourceLoadQuery {
  /** 设备/资源标识，必填，非空字符串 */
  resourceId: string;
  /** 起始时间 ISO 字符串，必填 */
  from: string;
  /** 结束时间 ISO 字符串，必填，必须晚于 from */
  to: string;
}

export interface ResourceScheduleItem {
  id: string;
  resourceId: string;
  taskName: string;
  startAt: string;
  endAt: string;
  /** 占用率 0-100 */
  loadPercent: number;
}

export interface ResourceLoadResponse {
  resourceId: string;
  from: string;
  to: string;
  items: ResourceScheduleItem[];
}

export interface LoadSummary {
  totalTasks: number;
  totalMinutes: number;
  averageLoadPercent: number;
  peakLoadPercent: number;
}

export type ErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_RESOURCE_ID'
  | 'INVALID_TIME_RANGE'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

export class ResourceLoadError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'ResourceLoadError';
    this.code = code;
  }
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

const API_PATH = '/api/tnet/page/resource-load';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseTime(value: string): number {
  const ts = Date.parse(value);
  return Number.isNaN(ts) ? Number.NaN : ts;
}

export const defaultHttpClient: HttpClient = {
  async get<T>(path: string, query?: Record<string, string>): Promise<T> {
    const search = new URLSearchParams();
    if (query) {
      for (const key of Object.keys(query)) {
        const v = query[key];
        if (typeof v === 'string') {
          search.set(key, v);
        }
      }
    }
    const qs = search.toString();
    const url = qs.length > 0 ? `${path}?${qs}` : path;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new ResourceLoadError('HTTP_ERROR', `HTTP ${res.status} for ${url}`);
    }
    const body: unknown = await res.json();
    return body as T;
  },
};

export function validateQuery(query: ResourceLoadQuery): void {
  if (query == null || typeof query !== 'object') {
    throw new ResourceLoadError('INVALID_QUERY', 'query 不能为空');
  }
  if (!isNonEmptyString(query.resourceId)) {
    throw new ResourceLoadError('INVALID_RESOURCE_ID', 'resourceId 必须为非空字符串');
  }
  if (!isNonEmptyString(query.from) || !isNonEmptyString(query.to)) {
    throw new ResourceLoadError('INVALID_TIME_RANGE', 'from/to 必须为非空 ISO 时间字符串');
  }
  const fromTs = parseTime(query.from);
  const toTs = parseTime(query.to);
  if (Number.isNaN(fromTs) || Number.isNaN(toTs)) {
    throw new ResourceLoadError('INVALID_TIME_RANGE', 'from/to 必须为合法时间');
  }
  if (toTs <= fromTs) {
    throw new ResourceLoadError('INVALID_TIME_RANGE', 'to 必须晚于 from');
  }
}

function isScheduleItem(value: unknown): value is ResourceScheduleItem {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.resourceId === 'string' &&
    typeof item.taskName === 'string' &&
    typeof item.startAt === 'string' &&
    typeof item.endAt === 'string' &&
    typeof item.loadPercent === 'number'
  );
}

function normalizeResponse(raw: unknown, query: ResourceLoadQuery): ResourceLoadResponse {
  if (raw == null || typeof raw !== 'object') {
    throw new ResourceLoadError('INVALID_RESPONSE', '响应格式非法');
  }
  const obj = raw as Record<string, unknown>;
  const itemsRaw = obj.items;
  if (!Array.isArray(itemsRaw)) {
    throw new ResourceLoadError('INVALID_RESPONSE', '响应缺少 items 数组');
  }
  const items: ResourceScheduleItem[] = [];
  for (const entry of itemsRaw) {
    if (!isScheduleItem(entry)) {
      throw new ResourceLoadError('INVALID_RESPONSE', 'items 中存在非法条目');
    }
    items.push(entry);
  }
  return {
    resourceId: typeof obj.resourceId === 'string' ? obj.resourceId : query.resourceId,
    from: typeof obj.from === 'string' ? obj.from : query.from,
    to: typeof obj.to === 'string' ? obj.to : query.to,
    items,
  };
}

export async function fetchResourceLoad(
  query: ResourceLoadQuery,
  client: HttpClient = defaultHttpClient,
): Promise<ResourceLoadResponse> {
  validateQuery(query);
  const raw = await client.get<unknown>(API_PATH, {
    resourceId: query.resourceId,
    from: query.from,
    to: query.to,
  });
  return normalizeResponse(raw, query);
}

export function buildLoadSummary(items: ResourceScheduleItem[]): LoadSummary {
  if (!Array.isArray(items) || items.length === 0) {
    return { totalTasks: 0, totalMinutes: 0, averageLoadPercent: 0, peakLoadPercent: 0 };
  }
  let totalMinutes = 0;
  let loadSum = 0;
  let peak = 0;
  for (const item of items) {
    const startTs = parseTime(item.startAt);
    const endTs = parseTime(item.endAt);
    if (!Number.isNaN(startTs) && !Number.isNaN(endTs) && endTs > startTs) {
      totalMinutes += Math.round((endTs - startTs) / 60000);
    }
    const load = Number.isFinite(item.loadPercent) ? item.loadPercent : 0;
    loadSum += load;
    if (load > peak) {
      peak = load;
    }
  }
  const averageLoadPercent = Math.round((loadSum / items.length) * 100) / 100;
  return {
    totalTasks: items.length,
    totalMinutes,
    averageLoadPercent,
    peakLoadPercent: peak,
  };
}

export async function loadResourceLoad(
  query: ResourceLoadQuery,
  client: HttpClient = defaultHttpClient,
): Promise<{ data: ResourceLoadResponse; summary: LoadSummary }> {
  const data = await fetchResourceLoad(query, client);
  const summary = buildLoadSummary(data.items);
  return { data, summary };
}

export interface ResourceLoadPageProps {
  client?: HttpClient;
  initialQuery?: ResourceLoadQuery;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: ResourceLoadResponse; summary: LoadSummary };

const DEFAULT_QUERY: ResourceLoadQuery = {
  resourceId: '',
  from: '',
  to: '',
};

export function ResourceLoadPage(props: ResourceLoadPageProps): React.ReactElement {
  const client = props.client ?? defaultHttpClient;
  const [query, setQuery] = React.useState<ResourceLoadQuery>(props.initialQuery ?? DEFAULT_QUERY);
  const [state, setState] = React.useState<LoadState>({ status: 'idle' });

  const runLoad = React.useCallback(
    async (next: ResourceLoadQuery): Promise<void> => {
      setState({ status: 'loading' });
      try {
        const result = await loadResourceLoad(next, client);
        setState({ status: 'ready', data: result.data, summary: result.summary });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setState({ status: 'error', message });
      }
    },
    [client],
  );

  React.useEffect(() => {
    if (props.initialQuery) {
      void runLoad(props.initialQuery);
    }
  }, [props.initialQuery, runLoad]);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void runLoad(query);
  };

  const onFieldChange =
    (field: keyof ResourceLoadQuery) =>
    (event: React.ChangeEvent<HTMLInputElement>): void => {
      const value = event.target.value;
      setQuery((prev) => ({ ...prev, [field]: value }));
    };

  return (
    <div data-testid="resource-load-page">
      <ProtoPage
        eyebrow="PROD-05 / 设备日程与负荷"
        title="设备日程与负荷"
        hint={
          <>
            按资源（设备）和时段看任务占用与负荷率。
            负荷是「这段时间被占了多少」——排程看它是为了知道还能不能塞活，不是为了考核设备。
          </>
        }
        tabs={[
          { label: '设备负荷（本步骤）', path: '/page/resource-load', current: true },
          { label: '方案比较', path: '/page/planning-comparison' },
          { label: '排程候选方案', path: '/page/schedule-review' },
          { label: '生产日历', path: '/planning/calendar' },
        ]}
        stepLabel={{ title: '计划链', note: '排程 → 负荷核对 → 冻结 → 发布 → 执行' }}
        steps={[
          { title: '排程', owner: '计划', state: 'done' },
          { title: '负荷核对', owner: '计划', state: 'current' },
          { title: '冻结占资源', owner: '计划' },
          { title: '发布', owner: '主管' },
          { title: '执行', owner: '车间' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '任务数', value: state.status === 'ready' ? state.summary.totalTasks : '—' },
              {
                label: '平均负荷',
                value: state.status === 'ready' ? `${state.summary.averageLoadPercent}%` : '—',
                tone: 'blue',
              },
              {
                label: '峰值负荷',
                value: state.status === 'ready' ? `${state.summary.peakLoadPercent}%` : '—',
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="按资源查询负荷"
        bleed={false}
        lead="选定资源与时段查占用明细。同一时段占用率超过 100% 说明排重了——冻结前必须解决，否则就是两台活抢一台机。"
      >
      <form onSubmit={onSubmit} className="resource-load-form">
        <label>
          资源标识
          <input
            type="text"
            name="resourceId"
            value={query.resourceId}
            onChange={onFieldChange('resourceId')}
            placeholder="如 DEV-001"
          />
        </label>
        <label>
          起始时间
          <input
            type="datetime-local"
            name="from"
            value={query.from}
            onChange={onFieldChange('from')}
          />
        </label>
        <label>
          结束时间
          <input
            type="datetime-local"
            name="to"
            value={query.to}
            onChange={onFieldChange('to')}
          />
        </label>
        <button type="submit">查询</button>
      </form>
      </ProtoSection>

      {state.status === 'loading' ? <p data-testid="resource-load-loading">加载中…</p> : null}
      {state.status === 'error' ? (
        <div className="notice" role="alert" data-testid="resource-load-error">
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <ProtoSection
          title="负荷明细"
          meta={`${state.data.items.length} 条`}
          lead={`任务 ${state.summary.totalTasks} 个 / 总时长 ${state.summary.totalMinutes} 分钟。占用率是这一时段该资源被占的比例，超 100% 即排重。`}
        >
          <div className="table-scroll">
          <table className="resource-load-table">
            <thead>
              <tr>
                <th>任务</th>
                <th>开始</th>
                <th>结束</th>
                <th>占用率</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.taskName}</td>
                  <td>{item.startAt}</td>
                  <td>{item.endAt}</td>
                  <td>{item.loadPercent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </ProtoSection>
      ) : null}

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>负荷超 100% 就是排重。</strong> 同一资源同一时段被排了两份活，冻结前必须解决。带着排重去冻结，执行时必然有一单要等。
        </p>
        <p>
          <strong>负荷不是考核指标。</strong> 负荷率说明「这段时间还能不能塞活」，不是评价设备好坏或人员绩效的依据。用它考核，数据就会被「优化」。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ResourceLoadPage;
