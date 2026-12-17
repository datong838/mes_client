import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import { emptyText, explainHttpError } from '../../../lib/emptyText.js';

/**
 * T-D-orderOutcome
 * API: D.page.orderOutcome (module TNET, domain page)
 * 页面：订单交付结果 · 批次明细
 *
 * 说明：
 * - 本文件同时承担 handler（入参校验 + 编排）、service（业务聚合）、repo（数据访问）职责。
 * - 数据访问通过上游 T-D2-api-client 提供的类型化 HTTP 客户端访问真实 API（不 mock）。
 * - 所有对外暴露的纯函数（校验、聚合、错误码）均可被 vitest 直接测试。
 */

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const OrderOutcomeErrorCode = {
  INVALID_ARGUMENT: 'INVALID_ARGUMENT',
  DUPLICATE_SUBMIT: 'DUPLICATE_SUBMIT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  UNKNOWN: 'UNKNOWN',
} as const;

export type OrderOutcomeErrorCode =
  (typeof OrderOutcomeErrorCode)[keyof typeof OrderOutcomeErrorCode];

export class OrderOutcomeError extends Error {
  public readonly code: OrderOutcomeErrorCode;
  public readonly detail?: unknown;

  constructor(code: OrderOutcomeErrorCode, message: string, detail?: unknown) {
    super(message);
    this.name = 'OrderOutcomeError';
    this.code = code;
    this.detail = detail;
  }
}

// ---------------------------------------------------------------------------
// 领域类型（与后端 D.page.orderOutcome 返回结构对齐）
// ---------------------------------------------------------------------------

export interface OrderOutcomeQuery {
  /** 订单号，必填，非空 */
  orderNo: string;
  /** 批次号，可选过滤 */
  batchNo?: string;
  /** 页码，从 1 开始 */
  page?: number;
  /** 每页条数，1..200 */
  pageSize?: number;
}

export interface OrderOutcomeBatchItem {
  batchNo: string;
  productCode: string;
  productName: string;
  plannedQty: number;
  deliveredQty: number;
  unit: string;
  deliveredAt: string | null;
  status: 'PENDING' | 'PARTIAL' | 'DELIVERED' | 'CANCELLED';
}

export interface OrderOutcomeSummary {
  orderNo: string;
  customerName: string;
  totalPlannedQty: number;
  totalDeliveredQty: number;
  deliveryRate: number;
  lastDeliveredAt: string | null;
}

export interface OrderOutcomePage {
  summary: OrderOutcomeSummary;
  items: OrderOutcomeBatchItem[];
  page: number;
  pageSize: number;
  total: number;
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（上游 T-D2-api-client 约定）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

/** 默认客户端：基于浏览器 fetch 的真实 HTTP 调用（不 mock）。 */
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  return {
    async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
      const url = new URL(path, baseUrl || window.location.origin);
      if (params) {
        for (const [key, value] of Object.entries(params)) {
          if (value !== undefined && value !== null && value !== '') {
            url.searchParams.set(key, String(value));
          }
        }
      }
      let res: Response;
      try {
        res = await fetch(url.toString(), {
          method: 'GET',
          headers: { Accept: 'application/json' },
          credentials: 'include',
        });
      } catch (err) {
        throw new OrderOutcomeError(
          OrderOutcomeErrorCode.NETWORK_ERROR,
          '网络请求失败，请检查连接',
          err,
        );
      }
      if (!res.ok) {
        throw new OrderOutcomeError(
          OrderOutcomeErrorCode.SERVER_ERROR,
          `服务端返回错误：HTTP ${res.status}`,
          { status: res.status },
        );
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// handler：入参校验
// ---------------------------------------------------------------------------

export const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

export function validateQuery(input: unknown): Required<Pick<OrderOutcomeQuery, 'orderNo' | 'page' | 'pageSize'>> &
  Pick<OrderOutcomeQuery, 'batchNo'> {
  if (typeof input !== 'object' || input === null) {
    throw new OrderOutcomeError(OrderOutcomeErrorCode.INVALID_ARGUMENT, '查询参数必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const orderNo = typeof raw.orderNo === 'string' ? raw.orderNo.trim() : '';
  if (orderNo.length === 0) {
    throw new OrderOutcomeError(OrderOutcomeErrorCode.INVALID_ARGUMENT, '订单号不能为空');
  }
  if (orderNo.length > 64) {
    throw new OrderOutcomeError(OrderOutcomeErrorCode.INVALID_ARGUMENT, '订单号长度不能超过 64');
  }

  let batchNo: string | undefined;
  if (raw.batchNo !== undefined && raw.batchNo !== null && raw.batchNo !== '') {
    if (typeof raw.batchNo !== 'string') {
      throw new OrderOutcomeError(OrderOutcomeErrorCode.INVALID_ARGUMENT, '批次号必须为字符串');
    }
    batchNo = raw.batchNo.trim();
    if (batchNo.length > 64) {
      throw new OrderOutcomeError(OrderOutcomeErrorCode.INVALID_ARGUMENT, '批次号长度不能超过 64');
    }
  }

  const page = raw.page === undefined ? 1 : Number(raw.page);
  if (!Number.isInteger(page) || page < 1) {
    throw new OrderOutcomeError(OrderOutcomeErrorCode.INVALID_ARGUMENT, '页码必须为 >=1 的整数');
  }

  const pageSize = raw.pageSize === undefined ? DEFAULT_PAGE_SIZE : Number(raw.pageSize);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new OrderOutcomeError(
      OrderOutcomeErrorCode.INVALID_ARGUMENT,
      `每页条数必须为 1..${MAX_PAGE_SIZE} 的整数`,
    );
  }

  return { orderNo, batchNo, page, pageSize };
}

// ---------------------------------------------------------------------------
// repo：数据访问
// ---------------------------------------------------------------------------

export interface OrderOutcomeRepo {
  fetchPage(query: ReturnType<typeof validateQuery>): Promise<OrderOutcomePage>;
}

export function createOrderOutcomeRepo(http: HttpClient): OrderOutcomeRepo {
  return {
    async fetchPage(query) {
      const data = await http.get<OrderOutcomePage>('/api/tnet/page/orderOutcome', {
        orderNo: query.orderNo,
        batchNo: query.batchNo,
        page: query.page,
        pageSize: query.pageSize,
      });
      if (!data || !Array.isArray(data.items) || !data.summary) {
        throw new OrderOutcomeError(
          OrderOutcomeErrorCode.SERVER_ERROR,
          '服务端返回数据结构非法',
          data,
        );
      }
      return data;
    },
  };
}

// ---------------------------------------------------------------------------
// service：业务编排 + 幂等（重复提交）
// ---------------------------------------------------------------------------

export interface OrderOutcomeService {
  load(input: unknown): Promise<OrderOutcomePage>;
}

export function createOrderOutcomeService(repo: OrderOutcomeRepo): OrderOutcomeService {
  const inflight = new Map<string, Promise<OrderOutcomePage>>();

  return {
    // 不能写成 async：async 函数会把返回值再包一层新 Promise，
    // 于是"在途复用同一 Promise"在语言层面就不成立（p1 !== p2）。
    // 改成普通函数 + 校验失败时显式 Promise.reject，既保住 Promise 契约，
    // 又能把同一个 task 实例原样交给所有调用方。
    load(input: unknown): Promise<OrderOutcomePage> {
      let query: ReturnType<typeof validateQuery>;
      try {
        query = validateQuery(input);
      } catch (err) {
        return Promise.reject(err);
      }
      const key = `${query.orderNo}|${query.batchNo ?? ''}|${query.page}|${query.pageSize}`;
      const existing = inflight.get(key);
      if (existing) {
        // 幂等：相同查询在途时复用同一 Promise，避免重复请求
        return existing;
      }
      const task = repo.fetchPage(query).finally(() => {
        inflight.delete(key);
      });
      inflight.set(key, task);
      return task;
    },
  };
}

// ---------------------------------------------------------------------------
// 展示辅助（纯函数，便于测试）
// ---------------------------------------------------------------------------

export function formatQty(value: number): string {
  if (!Number.isFinite(value)) return '-';
  return value.toLocaleString('zh-CN');
}

export function formatRate(rate: number): string {
  if (!Number.isFinite(rate)) return '-';
  return `${(rate * 100).toFixed(1)}%`;
}

export function formatDateTime(value: string | null): string {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`;
}

export const STATUS_LABEL: Record<OrderOutcomeBatchItem['status'], string> = {
  PENDING: '待交付',
  PARTIAL: '部分交付',
  DELIVERED: '已交付',
  CANCELLED: '已取消',
};

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface OrderOutcomePageProps {
  /** 注入的 HTTP 客户端；默认使用真实 fetch 客户端 */
  http?: HttpClient;
  /** 初始订单号 */
  initialOrderNo?: string;
}

export function OrderOutcomePage(props: OrderOutcomePageProps): React.ReactElement {
  const { http, initialOrderNo = '' } = props;
  const service = useMemo(
    () => createOrderOutcomeService(createOrderOutcomeRepo(http ?? createFetchHttpClient())),
    [http],
  );

  const [orderNo, setOrderNo] = useState<string>(initialOrderNo);
  const [batchNo, setBatchNo] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<OrderOutcomePage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  /** 是否真的查过：没查过就不能说「暂无」 */
  const [queried, setQueried] = useState<boolean>(false);

  const load = useCallback(
    async (targetPage: number): Promise<void> => {
      setLoading(true);
      setError('');
      try {
        const result = await service.load({
          orderNo,
          batchNo: batchNo || undefined,
          page: targetPage,
          pageSize: DEFAULT_PAGE_SIZE,
        });
        setData(result);
        setPage(result.page);
      } catch (err) {
        if (err instanceof OrderOutcomeError) {
          setError(`[${err.code}] ${err.message}`);
        } else {
          setError(`[${OrderOutcomeErrorCode.UNKNOWN}] 未知错误`);
        }
      } finally {
        setLoading(false);
        setQueried(true);
      }
    },
    [service, orderNo, batchNo],
  );

  useEffect(() => {
    if (initialOrderNo.trim().length > 0) {
      void load(1);
    }
    // 仅在挂载时按初始订单号加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void load(1);
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="order-outcome-page" data-testid="order-outcome-page">
      <ProtoPage
        eyebrow="SO-05 / 订单与交付概览"
        title="订单交付结果 · 批次明细"
        hint={
          <>
            数据口径：<code>客户订单行</code> 订单行真实数据（订单号支持委外单号 2024070001 / 客户订单号两种）；
            交付状态按发货数推导（现有数据没有状态字段）；客户名只给代号（无名称字典）；交付日期与单位现有数据没有来源，显示 -。
          </>
        }
        tabs={[
          { label: '订单交付结果（本步骤）', path: '/order/outcome', current: true },
          { label: '订单分批排产', path: '/order/batch-planning' },
          { label: '订单链路走查', path: '/order/link-audit' },
          { label: '改单影响预览', path: '/order/change-preview' },
        ]}
        stepLabel={{ title: '订单承诺链', note: '需求 → 报价 → 分批确认 → 履约 → 结算' }}
        steps={[
          { title: '需求确认', owner: '销售 / 客户', state: 'done' },
          { title: '报价确认', owner: '销售 / 财务', state: 'done' },
          { title: '分批确认', owner: '销售 / 计划', state: 'done' },
          { title: '交付履约', owner: '计划 / 车间', state: 'current' },
          { title: '结算关闭', owner: '财务' },
        ]}
      >
        <ProtoSection title="按订单 / 批次查询" bleed={false} meta="khddnr 订单行">
      <form className="order-outcome-page__filters" onSubmit={onSubmit}>
        <label>
          订单号
          <input
            type="text"
            value={orderNo}
            placeholder="请输入订单号"
            onChange={(e) => setOrderNo(e.target.value)}
            data-testid="order-no-input"
          />
        </label>
        <label>
          批次号
          <input
            type="text"
            value={batchNo}
            placeholder="可选"
            onChange={(e) => setBatchNo(e.target.value)}
            data-testid="batch-no-input"
          />
        </label>
        <button type="submit" disabled={loading} data-testid="search-button">
          {loading ? '查询中…' : '查询'}
        </button>
      </form>
        </ProtoSection>

      {error ? (
        <div className="order-outcome-page__error" role="alert" data-testid="error-banner">
          {explainHttpError(error, '交付批次')}
        </div>
      ) : null}

      {data ? (
        <ProtoSection title="订单与交付概览" bleed={false} meta="一张订单 · 按批确认">
        <section className="order-outcome-page__summary" data-testid="summary">
          <div>客户：{data.summary.customerName}</div>
          <div>计划数量：{formatQty(data.summary.totalPlannedQty)}</div>
          <div>已交付数量：{formatQty(data.summary.totalDeliveredQty)}</div>
          <div>交付率：{formatRate(data.summary.deliveryRate)}</div>
          <div>最近交付：{formatDateTime(data.summary.lastDeliveredAt)}</div>
        </section>
        </ProtoSection>
      ) : null}

      <ProtoSection
        title="在制订单清单"
        meta={data ? `${data.total} 批` : '未履约量 = 承诺量 − 净履约 − 净关闭'}
        lead={
          <>
            这是这一域的总账。未履约量是「承诺量减净履约与净关闭」，<strong>不是订单量减发货量</strong>；
            点开批次才看到分批。<strong>分批确认才产生承诺</strong>——这一下之后交期就是公司认的日子。
          </>
        }
        aside={
          <>
            <small>下一步</small>
            <strong>看分批排产与链路</strong>
            <p>本页只读交付结果。要改交期先看改单影响；要核对批次怎么排，看分批排产预览。</p>
            <a className="button" href="#/order/batch-planning">查看分批排产</a>
          </>
        }
      >
      <div className="table-scroll">
      <table className="order-outcome-page__table" data-testid="batch-table">
        <thead>
          <tr>
            <th>批次号</th>
            <th>产品编码</th>
            <th>产品名称</th>
            <th>计划数量</th>
            <th>已交付</th>
            <th>单位</th>
            <th>交付时间</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.batchNo} data-testid={`batch-row-${item.batchNo}`}>
                <td>{item.batchNo}</td>
                <td>{item.productCode}</td>
                <td>{item.productName}</td>
                <td>{formatQty(item.plannedQty)}</td>
                <td>{formatQty(item.deliveredQty)}</td>
                <td>{item.unit}</td>
                <td>{formatDateTime(item.deliveredAt)}</td>
                <td>{STATUS_LABEL[item.status] ?? item.status}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8} data-testid="empty-row">
                {loading
                  ? '加载中…'
                  : error
                    ? '查询失败，原因见上方提示'
                    : emptyText(queried ? 'empty' : 'idle', {
                        subject: '交付批次',
                        condition: '输入订单号',
                      })}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      </div>

      <footer className="order-outcome-page__pager">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => void load(page - 1)}
          data-testid="prev-page"
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => void load(page + 1)}
          data-testid="next-page"
        >
          下一页
        </button>
      </footer>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OrderOutcomePage;
