import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.salesHandoff (module TNET, domain page)
 *
 * Sales handoff page. Reads handoff cases from the real API through the typed
 * HTTP client produced by T-D2-api-client; no mocking. When the case source is
 * unavailable the page renders the same layout as the prototype domain
 * (header + filter bar + table + empty/error state) instead of a blank screen.
 */

export type HandoffStatus = 'pending' | 'accepted' | 'rejected';

export interface SalesHandoffCase {
  id: string;
  customerName: string;
  owner: string;
  amount: number;
  status: HandoffStatus;
  createdAt: string;
}

export interface SalesHandoffQuery {
  keyword?: string;
  status?: HandoffStatus | 'all';
  page: number;
  pageSize: number;
}

export interface SalesHandoffPageResult {
  items: SalesHandoffCase[];
  total: number;
}

export interface HttpClientLike {
  /**
   * 2026-12-04 修正：运行时注入的 `liveClient.get(path, query?)` 第二个参数是**扁平查询对象**。
   * 原来这里声明成 `{ query: {...} }` 包装形状，导致真实请求变成
   * `GET …/salesHandoff?query=%5Bobject+Object%5D` —— 关键字、分页、状态全部没送到后端
   * （页面永远显示同一页 20 行，搜索框形同虚设）。
   */
  get<T>(path: string, query?: Record<string, unknown>): Promise<T>;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error implements ApiErrorShape {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export const SALES_HANDOFF_ENDPOINT = '/api/tnet/d/page/salesHandoff';

const DEFAULT_PAGE_SIZE = 20;

const STATUS_LABELS: Record<HandoffStatus, string> = {
  pending: '待交接',
  accepted: '已接收',
  rejected: '已退回',
};

const STATUS_OPTIONS: Array<{ value: HandoffStatus | 'all'; label: string }> = [
  { value: 'all', label: '全部状态' },
  { value: 'pending', label: '待交接' },
  { value: 'accepted', label: '已接收' },
  { value: 'rejected', label: '已退回' },
];

/** Validate raw query input; throws ApiError with code INVALID_PARAM. */
export function normalizeQuery(input: Partial<SalesHandoffQuery>): SalesHandoffQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError('INVALID_PARAM', 'page 必须为正整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ApiError('INVALID_PARAM', 'pageSize 必须为 1..200 的整数');
  }
  const status = input.status ?? 'all';
  if (status !== 'all' && !(status in STATUS_LABELS)) {
    throw new ApiError('INVALID_PARAM', 'status 取值非法');
  }
  const keyword = (input.keyword ?? '').trim();
  return {
    page,
    pageSize,
    status,
    ...(keyword.length > 0 ? { keyword } : {}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new ApiError('INVALID_RESPONSE', `响应字段 ${field} 类型错误`);
  }
  return value;
}

function asNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new ApiError('INVALID_RESPONSE', `响应字段 ${field} 类型错误`);
  }
  return value;
}

/** Validate the raw API payload before it reaches the view layer. */
export function parsePageResult(payload: unknown): SalesHandoffPageResult {
  if (!isRecord(payload)) {
    throw new ApiError('INVALID_RESPONSE', '响应体不是对象');
  }
  const rawItems = payload.items;
  if (!Array.isArray(rawItems)) {
    throw new ApiError('INVALID_RESPONSE', '响应字段 items 必须为数组');
  }
  const items: SalesHandoffCase[] = rawItems.map((raw, index) => {
    if (!isRecord(raw)) {
      throw new ApiError('INVALID_RESPONSE', `items[${index}] 不是对象`);
    }
    // 真实接口（GET d/page/salesHandoff）返回大写状态（PENDING…），页面枚举是小写
    const rawStatus = asString(raw.status, `items[${index}].status`);
    const status = rawStatus.toLowerCase() as HandoffStatus;
    if (!(status in STATUS_LABELS)) {
      throw new ApiError('INVALID_RESPONSE', `items[${index}].status 取值非法`);
    }
    return {
      id: asString(raw.id, `items[${index}].id`),
      customerName: asString(raw.customerName, `items[${index}].customerName`),
      owner: asString(raw.owner, `items[${index}].owner`),
      amount: asNumber(raw.amount, `items[${index}].amount`),
      status,
      createdAt: asString(raw.createdAt, `items[${index}].createdAt`),
    };
  });
  const total = asNumber(payload.total, 'total');
  if (!Number.isInteger(total) || total < 0) {
    throw new ApiError('INVALID_RESPONSE', '响应字段 total 非法');
  }
  return { items, total };
}

/** Service: fetch one page of handoff cases from the real API. */
export async function fetchSalesHandoffPage(
  client: HttpClientLike,
  query: Partial<SalesHandoffQuery>,
): Promise<SalesHandoffPageResult> {
  const normalized = normalizeQuery(query);
  const payload = await client.get<unknown>(SALES_HANDOFF_ENDPOINT, {
    page: normalized.page,
    pageSize: normalized.pageSize,
    status: normalized.status,
    ...(normalized.keyword !== undefined ? { keyword: normalized.keyword } : {}),
  });
  return parsePageResult(payload);
}

export function formatAmount(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '-';
  }
  return amount.toFixed(2);
}

export interface SalesHandoffPageProps {
  client: HttpClientLike;
}

export function SalesHandoffPage(props: SalesHandoffPageProps): React.ReactElement {
  const { client } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<HandoffStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SalesHandoffPageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const pageSize = DEFAULT_PAGE_SIZE;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSalesHandoffPage(client, {
        keyword,
        status,
        page,
        pageSize,
      });
      setData(result);
    } catch (err) {
      const apiErr: ApiErrorShape =
        err instanceof ApiError
          ? { code: err.code, message: err.message }
          : { code: 'NETWORK_ERROR', message: '交接案例读取失败' };
      setError(apiErr);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (data === null) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / pageSize));
  }, [data, pageSize]);

  const onSearchSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <section className="tnet-page tnet-page--sales-handoff" data-testid="sales-handoff-page">

      <ProtoPage
        eyebrow="SO-12 / 销售交接"
        title="销售交接"
        hint={
          <>
            客户从一位销售交给另一位时，案例（客户、金额、未结事项）要一起交接。
            <strong>交接的是责任，不是账</strong>——应收、合同主体都不因为换人而变。
          </>
        }
        tabs={[
          { label: '销售交接（本步骤）', path: '/page/sales-handoff', current: true },
          { label: '未交付订单任务', path: '/page/sales-task-route' },
          { label: '订单履约风险', path: '/page/sales-risk-overview' },
          { label: '客户结算与授信', path: '/finance/customer-credit' },
        ]}
        steps={[
          { title: '客户跟进', owner: '销售' },
          { title: '接单报价', owner: '销售' },
          { title: '交付跟进', owner: '销售', state: 'current' },
          { title: '回款跟进', owner: '财务' },
          { title: '客户交接', owner: '销售主管' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '交接案例', value: `${data?.total ?? 0} 个` },
              { label: '本页显示', value: `${data?.items.length ?? 0} 行` },
              {
                label: '当前筛选',
                value: status === 'all' ? '全部' : STATUS_LABELS[status],
              },
            ]}
          />
        }
      >
        <form className="toolbar" onSubmit={onSearchSubmit} data-testid="sales-handoff-filters">
        <input
          className="tnet-input"
          type="search"
          aria-label="搜索客户或负责人"
          placeholder="搜索客户或负责人"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <select
          className="tnet-select"
          aria-label="状态筛选"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as HandoffStatus | 'all');
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button className="tnet-button" type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error !== null ? (
        <div className="notice" role="alert" data-testid="sales-handoff-error">
          <span>[{error.code}] 交接案例暂不可用：{error.message}</span>
          <button className="tnet-button" type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      ) : null}

        <ProtoSection
          title="交接案例清单"
          meta={`共 ${data?.total ?? 0} 个`}
          lead="每条案例对应一个客户。交接前要看清楚：未交付订单、未收款、未关闭的投诉，这三样漏一样，接手的人就会踩坑。"
        >
          <div className="table-scroll">
      <table className="tnet-table" data-testid="sales-handoff-table">
        <thead>
          <tr>
            <th scope="col">案例号</th>
            <th scope="col">客户</th>
            <th scope="col">负责人</th>
            <th scope="col">金额</th>
            <th scope="col">状态</th>
            <th scope="col">创建时间</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={6} className="tnet-table__loading">
                加载中…
              </td>
            </tr>
          ) : data !== null && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`sales-handoff-row-${item.id}`}>
                <td>{item.id}</td>
                <td>{item.customerName}</td>
                <td>{item.owner}</td>
                <td>{formatAmount(item.amount)}</td>
                <td>{STATUS_LABELS[item.status]}</td>
                <td>{item.createdAt}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="tnet-table__empty">
                暂无交接案例
              </td>
            </tr>
          )}
        </tbody>
      </table>
          </div>

      <footer className="tnet-page__pager" data-testid="sales-handoff-pager">
        <button
          className="tnet-button"
          type="button"
          disabled={loading || page <= 1}
          onClick={() => setPage((prev) => Math.max(1, prev - 1))}
        >
          上一页
        </button>
        <span className="tnet-page__pager-info">
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          className="tnet-button"
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((prev) => prev + 1)}
        >
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>交接的是责任人，不是账。</strong> 换人之后应收还挂在客户名下、合同主体也没变。把交接当成「账也转过去了」会导致催款找错人。
          </p>
          <p>
            <strong>未结事项要一起交。</strong> 未发完的订单、未核销的应收、未关闭的投诉，这三样是接手人最容易漏的。只交客户名等于没交接。
          </p>
        </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default SalesHandoffPage;
