import * as React from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 2026-12-04 修正：后端 `page/customerService/overview` 实测返回 `status: 'active'`
 * （hr-design.page.ts 里硬编码），而前端枚举只有 online/offline/maintenance，
 * 于是 normalizeItem 抛 INVALID_RESPONSE → 整页进入 error 态、KPI 全是 0，
 * 而接口其实有 20 条客户数据。这里补上 'active' 并等同「在线」。
 */
export type ServiceStatus = 'online' | 'offline' | 'maintenance' | 'active';

export interface CustomerServiceItem {
  id: string;
  name: string;
  category: string;
  status: ServiceStatus;
  responseMinutes: number;
  satisfaction: number;
  monthlyTickets: number;
}

export interface CustomerServiceOverview {
  total: number;
  online: number;
  avgResponseMinutes: number;
  avgSatisfaction: number;
  items: CustomerServiceItem[];
}

export interface ParsedOverviewQuery {
  keyword: string;
  page: number;
  pageSize: number;
}

export interface HttpResponseLike {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export type FetchLike = (
  input: string,
  init?: { method?: string; headers?: Record<string, string> },
) => Promise<HttpResponseLike>;

export interface OverviewRepo {
  load: (rawQuery?: unknown) => Promise<CustomerServiceOverview>;
}

export interface CustomerServicePageProps {
  repo?: OverviewRepo;
  initialQuery?: unknown;
}

export const CUSTOMER_SERVICE_ENDPOINT = '/api/tnet/page/customerService/overview';
export const MAX_KEYWORD_LENGTH = 64;
export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

const DEFAULT_PAGE = 1;
const STATUS_VALUES: readonly ServiceStatus[] = ['online', 'offline', 'maintenance', 'active'];

const STATUS_LABEL: Record<ServiceStatus, string> = {
  online: '在线',
  offline: '离线',
  maintenance: '维护中',
  active: '在线',
};

export class ValidationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

function readInt(value: unknown, field: string, fallback: number, min: number, max: number): number {
  if (value === undefined || value === null) {
    return fallback;
  }
  let parsed: number;
  if (typeof value === 'number') {
    parsed = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      throw new ValidationError('INVALID_PARAM', field + ' 必须是正整数');
    }
    parsed = Number(trimmed);
  } else {
    throw new ValidationError('INVALID_PARAM', field + ' 类型不合法');
  }
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new ValidationError('INVALID_PARAM', field + ' 超出范围 [' + String(min) + ', ' + String(max) + ']');
  }
  return parsed;
}

export function parseOverviewQuery(raw?: unknown): ParsedOverviewQuery {
  if (raw !== undefined && raw !== null && (typeof raw !== 'object' || Array.isArray(raw))) {
    throw new ValidationError('INVALID_PARAM', 'query 必须是对象');
  }
  const source = (raw === undefined || raw === null ? {} : raw) as Record<string, unknown>;

  const keywordRaw = source.keyword;
  let keyword = '';
  if (keywordRaw !== undefined && keywordRaw !== null) {
    if (typeof keywordRaw !== 'string') {
      throw new ValidationError('INVALID_PARAM', 'keyword 必须是字符串');
    }
    keyword = keywordRaw.trim();
    if (keyword.length > MAX_KEYWORD_LENGTH) {
      throw new ValidationError('INVALID_PARAM', 'keyword 长度不能超过 ' + String(MAX_KEYWORD_LENGTH));
    }
  }

  const page = readInt(source.page, 'page', DEFAULT_PAGE, 1, 1000);
  const pageSize = readInt(source.pageSize, 'pageSize', DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);

  return { keyword, page, pageSize };
}

export function buildOverviewUrl(query: ParsedOverviewQuery): string {
  const parts: string[] = ['page=' + String(query.page), 'pageSize=' + String(query.pageSize)];
  if (query.keyword.length > 0) {
    parts.push('keyword=' + encodeURIComponent(query.keyword));
  }
  return CUSTOMER_SERVICE_ENDPOINT + '?' + parts.join('&');
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApiError('INVALID_RESPONSE', 200, field + ' 必须是非空字符串');
  }
  return value.trim();
}

function requireNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ApiError('INVALID_RESPONSE', 200, field + ' 必须是 >= 0 的数字');
  }
  return value;
}

function requireStatus(value: unknown, field: string): ServiceStatus {
  if (typeof value !== 'string' || !STATUS_VALUES.includes(value as ServiceStatus)) {
    throw new ApiError('INVALID_RESPONSE', 200, field + ' 不是合法的服务状态');
  }
  return value as ServiceStatus;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function normalizeItem(raw: unknown, index: number): CustomerServiceItem {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new ApiError('INVALID_RESPONSE', 200, 'items[' + String(index) + '] 必须是对象');
  }
  const source = raw as Record<string, unknown>;
  const prefix = 'items[' + String(index) + '].';
  return {
    id: requireString(source.id, prefix + 'id'),
    name: requireString(source.name, prefix + 'name'),
    category: requireString(source.category, prefix + 'category'),
    status: requireStatus(source.status, prefix + 'status'),
    responseMinutes: requireNumber(source.responseMinutes, prefix + 'responseMinutes'),
    satisfaction: requireNumber(source.satisfaction, prefix + 'satisfaction'),
    monthlyTickets: requireNumber(source.monthlyTickets, prefix + 'monthlyTickets'),
  };
}

export function normalizeOverview(payload: unknown): CustomerServiceOverview {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new ApiError('INVALID_RESPONSE', 200, '响应体必须是对象');
  }
  const source = payload as Record<string, unknown>;
  if (!Array.isArray(source.items)) {
    throw new ApiError('INVALID_RESPONSE', 200, '响应体缺少 items 数组');
  }
  const items = source.items.map((raw: unknown, index: number) => normalizeItem(raw, index));

  let online = 0;
  let responseSum = 0;
  let satisfactionSum = 0;
  for (const item of items) {
    if (item.status === 'online' || item.status === 'active') {
      online += 1;
    }
    responseSum += item.responseMinutes;
    satisfactionSum += item.satisfaction;
  }

  return {
    total: items.length,
    online,
    avgResponseMinutes: items.length === 0 ? 0 : round1(responseSum / items.length),
    avgSatisfaction: items.length === 0 ? 0 : round1(satisfactionSum / items.length),
    items,
  };
}

function resolveFetcher(fetcher?: FetchLike): FetchLike {
  if (fetcher !== undefined) {
    return fetcher;
  }
  const scope = globalThis as { fetch?: unknown };
  if (typeof scope.fetch !== 'function') {
    throw new ApiError('FETCH_UNAVAILABLE', 0, '当前运行环境不支持 fetch，无法访问真 API');
  }
  return scope.fetch as unknown as FetchLike;
}

export function createOverviewRepo(options: { fetcher?: FetchLike } = {}): OverviewRepo {
  const inflight = new Map<string, Promise<CustomerServiceOverview>>();
  return {
    load(rawQuery?: unknown): Promise<CustomerServiceOverview> {
      const query = parseOverviewQuery(rawQuery);
      const url = buildOverviewUrl(query);
      const pending = inflight.get(url);
      if (pending !== undefined) {
        return pending;
      }
      const task = (async (): Promise<CustomerServiceOverview> => {
        const fetcher = resolveFetcher(options.fetcher);
        let response: HttpResponseLike;
        try {
          response = await fetcher(url, { method: 'GET', headers: { accept: 'application/json' } });
        } catch (err) {
          throw new ApiError('NETWORK_ERROR', 0, err instanceof Error ? err.message : '网络请求失败');
        }
        if (!response.ok) {
          throw new ApiError('HTTP_ERROR', response.status, '接口返回状态码 ' + String(response.status));
        }
        let payload: unknown;
        try {
          payload = await response.json();
        } catch (err) {
          throw new ApiError(
            'INVALID_RESPONSE',
            response.status,
            err instanceof Error ? err.message : '响应不是合法 JSON',
          );
        }
        return normalizeOverview(payload);
      })();
      inflight.set(url, task);
      task.then(
        () => {
          inflight.delete(url);
        },
        () => {
          inflight.delete(url);
        },
      );
      return task;
    },
  };
}

function readErrorCode(err: unknown): string {
  if (err instanceof ValidationError || err instanceof ApiError) {
    return err.code;
  }
  return 'UNKNOWN_ERROR';
}

function safeParseQuery(raw: unknown): ParsedOverviewQuery {
  try {
    return parseOverviewQuery(raw);
  } catch {
    return { keyword: '', page: DEFAULT_PAGE, pageSize: DEFAULT_PAGE_SIZE };
  }
}

export function CustomerServicePage(props: CustomerServicePageProps): React.ReactElement {
  const repo = React.useMemo<OverviewRepo>(() => props.repo ?? createOverviewRepo(), [props.repo]);
  const [query, setQuery] = React.useState<ParsedOverviewQuery>(() => safeParseQuery(props.initialQuery));
  const [keywordInput, setKeywordInput] = React.useState<string>(
    () => safeParseQuery(props.initialQuery).keyword,
  );
  const [overview, setOverview] = React.useState<CustomerServiceOverview | null>(null);
  const [phase, setPhase] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = React.useState<{ code: string; message: string } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    setPhase('loading');
    setError(null);
    repo.load(query).then(
      (data: CustomerServiceOverview) => {
        if (cancelled) {
          return;
        }
        setOverview(data);
        setPhase('ready');
      },
      (err: unknown) => {
        if (cancelled) {
          return;
        }
        setPhase('error');
        setError({ code: readErrorCode(err), message: err instanceof Error ? err.message : '请求失败' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repo, query]);

  const onSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      try {
        const next = parseOverviewQuery({ keyword: keywordInput, page: 1, pageSize: query.pageSize });
        if (next.keyword === query.keyword && next.page === query.page && next.pageSize === query.pageSize) {
          return;
        }
        setQuery(next);
      } catch (err) {
        setPhase('error');
        setError({ code: readErrorCode(err), message: err instanceof Error ? err.message : '参数不合法' });
      }
    },
    [keywordInput, query.keyword, query.page, query.pageSize],
  );

  const onKeywordChange = React.useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setKeywordInput(event.target.value);
  }, []);

  const onRefresh = React.useCallback(() => {
    setQuery((current) => ({ keyword: current.keyword, page: current.page, pageSize: current.pageSize }));
  }, []);

  const rows = overview === null ? [] : overview.items;

  return (
    <section data-testid="customer-service-page">

      <ProtoPage
        eyebrow="SO-01 / 企业服务与客户满意度"
        title="企业服务概览"
        hint={
          <>
            实时汇总企业服务队列的在线状态、响应时效与客户满意度。
            这是对客服务窗口的仪表盘——看的是「客户在等多久」，不是「我们做了多少」。
          </>
        }
        tabs={[
          { label: '服务概览（本步骤）', path: '/page/customer-service', current: true },
          { label: '客户问题与改进措施', path: '/page/complaint-measures' },
          { label: '销售交接', path: '/page/sales-handoff' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '服务链', note: '咨询受理 → 响应 → 处理 → 回访 → 改进' }}
        steps={[
          { title: '咨询受理', owner: '客服', state: 'done' },
          { title: '在线响应', owner: '客服', state: 'current' },
          { title: '工单处理', owner: '责任部门' },
          { title: '客户回访', owner: '客服' },
          { title: '改进闭环', owner: '质量 / 管理' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '服务总数', value: overview?.total ?? 0 },
              { label: '在线服务', value: overview?.online ?? 0, tone: 'green' },
              { label: '平均响应', value: overview ? `${overview.avgResponseMinutes} 分钟` : '—' },
              { label: '平均满意度', value: overview?.avgSatisfaction ?? '—', tone: 'blue' },
            ]}
          />
        }
      >
      <ProtoSection
        title="服务队列"
        meta={`${rows.length} 项`}
        lead="按服务看状态、响应分钟数与满意度。响应慢不等于服务差——要看是不是在线排队；满意度是客户打的，不是内部填的。"
      >
      {overview !== null && overview.total > 0 && overview.avgResponseMinutes === 0 && overview.avgSatisfaction === 0 && (
        <p className="source-missing-note" data-testid="customer-service-metrics-source-missing">
          来源缺失：现有数据没有客服工单表，「平均响应」与「平均满意度」后端恒返回 0（不是真的 0 分钟/0 分）。
          服务总数与在线数来自真实客户主数据。
        </p>
      )}
      <form className="tnet-customer-service__filters" onSubmit={onSubmit}>
        <label htmlFor="customer-service-keyword">服务名称</label>
        <input
          id="customer-service-keyword"
          name="keyword"
          type="text"
          value={keywordInput}
          maxLength={MAX_KEYWORD_LENGTH}
          placeholder="支持按服务名称或类别搜索"
          onChange={onKeywordChange}
        />
        <button type="submit">查询</button>
        <button type="button" onClick={onRefresh} disabled={phase === 'loading'}>
          刷新
        </button>
      </form>
      {error === null ? null : (
        <div className="notice" role="alert">
          <span>{'[' + error.code + '] ' + error.message}</span>
        </div>
      )}
      {phase === 'loading' ? <p className="tnet-customer-service__loading">加载中…</p> : null}
      <div className="table-scroll">
      <table className="tnet-customer-service__table">
        <thead>
          <tr>
            <th scope="col">服务</th>
            <th scope="col">类别</th>
            <th scope="col">状态</th>
            <th scope="col">响应（分钟）</th>
            <th scope="col">满意度</th>
            <th scope="col">本月工单</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6}>暂无数据</td>
            </tr>
          ) : (
            rows.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.category}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.responseMinutes}</td>
                <td>{item.satisfaction}</td>
                <td>{item.monthlyTickets}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>满意度是客户给的，不是内部填的。</strong> 平均满意度反映客户评分；响应分钟数是客观时效。两者要分开看，不能用一个数字盖住另一个。
        </p>
        <p>
          <strong>在线不等于能接。</strong> 服务在线只是队列可接入；真正能不能及时响应要看排队与工单量。别把「在线数」当成「服务能力」。
        </p>
      </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default CustomerServicePage;
