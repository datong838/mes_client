import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.salesTaskRoute —— 未交付订单任务（TNET / page 域）
 *
 * 数据口径（2026-12-03 对齐服务端，之前这页读 amount/orderNo 等不存在的字段）：
 *   GET /api/tnet/page/salesTaskRoute?keyword=&page=&pageSize=
 *     items[i] = { id, taskNo 订单号(wfddbh), customerName 客户名称,
 *                  remainQty 未交数量, deliveredRate 交付进度%, dueAt 计划交期,
 *                  status 'PENDING' | 'IN_PROGRESS' }
 *   只列「订货量 > 实际发货量」的订单，按交期升序——也就是真正需要跟的未交付任务。
 *
 * 老库这条链路可证的事实只有这些：没有「需求单号 / 销售订单号 / 金额」，
 * 也没有「新建任务 / 转订单」的写接口，因此页面不再提供这三个字段与两个按钮。
 */

export type SalesTaskStatus = 'PENDING' | 'IN_PROGRESS';

export interface SalesTaskRouteItem {
  id: string;
  taskNo: string;
  customerName: string;
  remainQty: number;
  deliveredRate: number;
  dueAt: string;
  status: SalesTaskStatus;
}

export interface SalesTaskRouteListResult {
  items: SalesTaskRouteItem[];
  total: number;
  page?: number;
  pageSize?: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export const API_BASE = '/api/tnet/page/salesTaskRoute';

export const ERROR_CODES = {
  INVALID_PARAM: 'E_INVALID_PARAM',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class SalesTaskRouteError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'SalesTaskRouteError';
    this.code = code;
  }
}

export const PAGE_SIZE = 20;

/** 业务层：查询未交付订单任务 */
export async function fetchSalesTaskRoutes(
  client: TypedHttpClient,
  keyword: string,
  page = 1,
  pageSize = PAGE_SIZE,
): Promise<SalesTaskRouteListResult> {
  if (!Number.isInteger(page) || page < 1) {
    throw new SalesTaskRouteError(ERROR_CODES.INVALID_PARAM, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new SalesTaskRouteError(ERROR_CODES.INVALID_PARAM, 'pageSize 必须在 1..200 之间');
  }
  try {
    const query: Record<string, string | number> = { page, pageSize };
    if (keyword.trim().length > 0) {
      query.keyword = keyword.trim();
    }
    const result = await client.get<SalesTaskRouteListResult>(`${API_BASE}/list`, query);
    if (!result || !Array.isArray(result.items)) {
      throw new SalesTaskRouteError(ERROR_CODES.UNKNOWN, '接口返回结构异常');
    }
    return result;
  } catch (err) {
    throw normalizeError(err);
  }
}

function normalizeError(err: unknown): SalesTaskRouteError {
  if (err instanceof SalesTaskRouteError) {
    return err;
  }
  if (err && typeof err === 'object') {
    const maybe = err as Partial<ApiErrorShape>;
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      const code = (Object.values(ERROR_CODES) as string[]).includes(maybe.code)
        ? (maybe.code as ErrorCode)
        : ERROR_CODES.UNKNOWN;
      return new SalesTaskRouteError(code, maybe.message);
    }
  }
  return new SalesTaskRouteError(ERROR_CODES.NETWORK, '网络异常，请稍后重试');
}

export interface SalesTaskRoutePageProps {
  client: TypedHttpClient;
}

const STATUS_LABEL: Record<SalesTaskStatus, string> = {
  PENDING: '未发货',
  IN_PROGRESS: '部分发货',
};

export function SalesTaskRoutePage({ client }: SalesTaskRoutePageProps): React.ReactElement {
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<SalesTaskRouteItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSalesTaskRoutes(client, keyword, page, PAGE_SIZE);
      setItems(result.items ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      const e = normalizeError(err);
      setError(`[${e.code}] ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, page]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total]);

  return (
    <div data-testid="sales-task-route-page">
      <ProtoPage
        eyebrow="SO-11 / 未交付订单任务"
        title="未交付订单任务"
        hint={
          <>
            订货量大于实发量的订单按交期升序排。交付进度 = 已发 ÷ 订货——
            这页是销售跟单的待办清单：还没发完的单，按交期先后推。
          </>
        }
        tabs={[
          { label: '未交付任务（本步骤）', path: '/page/sales-task-route', current: true },
          { label: '交付风险', path: '/order/delivery-risk' },
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '发货台账', path: '/delivery/shipping' },
        ]}
        stepLabel={{ title: '订单链', note: '订单成立 → 排产 → 发货 → 交付完成' }}
        steps={[
          { title: '订单成立', owner: '跟单', state: 'done' },
          { title: '排产交付', owner: '计划 / 车间', state: 'done' },
          { title: '未交付跟单', owner: '销售 / 跟单', state: 'current' },
          { title: '发货出库', owner: '发运' },
          { title: '交付完成', owner: '客户签收' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '未交付订单', value: `${total} 单`, tone: 'amber' },
              {
                label: '部分发货',
                value: `${items.filter((i) => i.status === 'IN_PROGRESS').length} 单`,
                tone: 'blue',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="未交付订单"
        meta={`共 ${total} 单`}
        lead="按交期升序，最急的排前面。未交数量是还欠客户的量；交付进度按已发÷订货算，不是按时间算。"
      >
      <div className="toolbar">
        <label htmlFor="str-kw">搜索</label>
        <input
          id="str-kw"
          placeholder="订单号 / 客户"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <button type="button" onClick={() => void reload()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </div>

      {error ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="sales-task-route-page__table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>客户</th>
            <th className="number">未交数量</th>
            <th className="number">交付进度</th>
            <th>计划交期</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={6}>暂无数据</td>
            </tr>
          ) : (
            items.map((it) => (
              <tr key={it.id} data-testid={`row-${it.id}`}>
                <td>{it.taskNo}</td>
                <td>{it.customerName || '—'}</td>
                <td className="number">{Number(it.remainQty ?? 0).toLocaleString('zh-CN')}</td>
                <td className="number">{Number(it.deliveredRate ?? 0)}%</td>
                <td>{it.dueAt ? String(it.dueAt).slice(0, 10) : '—'}</td>
                <td>{STATUS_LABEL[it.status] ?? it.status}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>进度是发货进度，不是时间进度。</strong> 交付进度 = 已发 ÷ 订货。交期过了一半但一发没发，进度还是 0——不能用「时间过半」安慰自己。
        </p>
        <p>
          <strong>按交期升序就是优先级。</strong> 最急的排最前。要先发哪些，看这张表的顺序，不用另开一份优先级表。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SalesTaskRoutePage;
