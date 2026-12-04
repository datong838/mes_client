import { Pager, usePagedRows } from '../../../components/Pager.js';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.orderBatchPlanning
 * 预览订单分批安排 页面。
 *
 * 数据来源：真实 HTTP API（T-D2-api-client 提供的类型化客户端约定）。
 * 本文件内自带 handler（入参校验 + 编排）、service（业务计算）、repo（HTTP 访问）三层，
 * 每层都有明确的错误码，便于测试与排障。
 */

// ---------------------------------------------------------------------------
// 领域类型
// ---------------------------------------------------------------------------

export interface OrderLine {
  orderId: string;
  sku: string;
  quantity: number;
  /** 交期（ISO 日期，YYYY-MM-DD） */
  dueDate: string;
  /** 优先级，数值越大越优先 */
  priority: number;
}

export interface BatchPlanItem {
  batchNo: number;
  orderIds: string[];
  totalQuantity: number;
  earliestDueDate: string;
}

export interface BatchPlan {
  planId: string;
  generatedAt: string;
  batches: BatchPlanItem[];
}

export interface BatchPlanningQuery {
  /** 单批最大数量，正整数 */
  maxBatchSize: number;
  /** 可选：只看某个 SKU */
  sku?: string;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_RESPONSE: 'E_INVALID_RESPONSE',
  NETWORK: 'E_NETWORK',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

export class AppError extends Error {
  public readonly code: ErrorCodeValue;
  constructor(code: ErrorCodeValue, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// repo 层：真实 HTTP 访问（不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, params?: Record<string, string | number>): Promise<T>;
}

/** 默认客户端：基于 fetch，接真实后端 API。 */
export const defaultHttpClient: HttpClient = {
  async get<T>(path: string, params?: Record<string, string | number>): Promise<T> {
    const url = new URL(path, resolveBaseUrl());
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, String(v));
      }
    }
    let res: Response;
    try {
      res = await fetch(url.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
    } catch (err) {
      throw new AppError(ErrorCode.NETWORK, `网络请求失败: ${String(err)}`);
    }
    if (!res.ok) {
      throw new AppError(ErrorCode.NETWORK, `HTTP ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as T;
  },
};

function resolveBaseUrl(): string {
  const g = globalThis as { __MES_API_BASE__?: string; location?: { origin?: string } };
  if (typeof g.__MES_API_BASE__ === 'string' && g.__MES_API_BASE__.length > 0) {
    return g.__MES_API_BASE__;
  }
  if (g.location && typeof g.location.origin === 'string') {
    return g.location.origin;
  }
  return 'http://localhost:8080';
}

export interface OrderBatchPlanningRepo {
  fetchOrderLines(query: BatchPlanningQuery): Promise<OrderLine[]>;
}

export function createOrderBatchPlanningRepo(http: HttpClient): OrderBatchPlanningRepo {
  return {
    async fetchOrderLines(query: BatchPlanningQuery): Promise<OrderLine[]> {
      const params: Record<string, string | number> = { maxBatchSize: query.maxBatchSize };
      if (query.sku !== undefined) {
        params.sku = query.sku;
      }
      const raw = await http.get<unknown>('/api/tnet/page/orderBatchPlanning/orderLines', params);
      return parseOrderLines(raw);
    },
  };
}

function parseOrderLines(raw: unknown): OrderLine[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
      ? ((raw as { items: unknown[] }).items)
      : null;
  if (list === null) {
    throw new AppError(ErrorCode.INVALID_RESPONSE, '响应格式非法：期望订单行数组');
  }
  return list.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new AppError(ErrorCode.INVALID_RESPONSE, `第 ${idx} 条订单行非法`);
    }
    const o = item as Record<string, unknown>;
    const orderId = o.orderId;
    const sku = o.sku;
    const quantity = o.quantity;
    const dueDate = o.dueDate;
    const priority = o.priority;
    if (typeof orderId !== 'string' || orderId.length === 0) {
      throw new AppError(ErrorCode.INVALID_RESPONSE, `第 ${idx} 条订单行 orderId 非法`);
    }
    if (typeof sku !== 'string' || sku.length === 0) {
      throw new AppError(ErrorCode.INVALID_RESPONSE, `第 ${idx} 条订单行 sku 非法`);
    }
    if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0) {
      throw new AppError(ErrorCode.INVALID_RESPONSE, `第 ${idx} 条订单行 quantity 非法`);
    }
    if (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      throw new AppError(ErrorCode.INVALID_RESPONSE, `第 ${idx} 条订单行 dueDate 非法`);
    }
    if (typeof priority !== 'number' || !Number.isFinite(priority)) {
      throw new AppError(ErrorCode.INVALID_RESPONSE, `第 ${idx} 条订单行 priority 非法`);
    }
    return { orderId, sku, quantity, dueDate, priority };
  });
}

// ---------------------------------------------------------------------------
// service 层：分批业务计算
// ---------------------------------------------------------------------------

export function validateQuery(query: BatchPlanningQuery): void {
  if (!query || typeof query !== 'object') {
    throw new AppError(ErrorCode.INVALID_QUERY, '查询参数缺失');
  }
  if (!Number.isInteger(query.maxBatchSize) || query.maxBatchSize <= 0) {
    throw new AppError(ErrorCode.INVALID_QUERY, 'maxBatchSize 必须为正整数');
  }
  if (query.sku !== undefined && (typeof query.sku !== 'string' || query.sku.trim().length === 0)) {
    throw new AppError(ErrorCode.INVALID_QUERY, 'sku 若提供必须为非空字符串');
  }
}

/**
 * 分批算法：按优先级降序、交期升序排序后，贪心装箱，单批数量不超过 maxBatchSize。
 * 单行数量超过 maxBatchSize 时，拆分为多批。
 */
export function buildBatchPlan(lines: OrderLine[], maxBatchSize: number): BatchPlan {
  // 防呆：maxBatchSize ≤ 0 时贪心装箱永远装不进去（capacity 恒 ≤0 → flush→重建批次无限循环，
  // 实测直接把测试 worker 撑到 heap OOM，且是静默的：整个测试文件不产出结果）。
  // 契约：非法批次容量 = 空计划（由 validateQuery 在入口拒绝，这里只是兜底）。
  if (!(maxBatchSize > 0)) {
    return { planId: '', generatedAt: new Date(0).toISOString(), batches: [] };
  }
  const sorted = [...lines].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
    return a.orderId < b.orderId ? -1 : a.orderId > b.orderId ? 1 : 0;
  });

  const batches: BatchPlanItem[] = [];
  let current: BatchPlanItem | null = null;

  const flush = (): void => {
    if (current) {
      batches.push(current);
      current = null;
    }
  };

  for (const line of sorted) {
    let remaining = line.quantity;
    while (remaining > 0) {
      if (!current) {
        current = {
          batchNo: batches.length + 1,
          orderIds: [],
          totalQuantity: 0,
          earliestDueDate: line.dueDate,
        };
      }
      const capacity = maxBatchSize - current.totalQuantity;
      if (capacity <= 0) {
        flush();
        continue;
      }
      const take = Math.min(capacity, remaining);
      current.totalQuantity += take;
      remaining -= take;
      if (!current.orderIds.includes(line.orderId)) {
        current.orderIds.push(line.orderId);
      }
      if (line.dueDate < current.earliestDueDate) {
        current.earliestDueDate = line.dueDate;
      }
      if (current.totalQuantity >= maxBatchSize) {
        flush();
      }
    }
  }
  flush();

  return {
    planId: `PLAN-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    batches,
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排 + 幂等
// ---------------------------------------------------------------------------

export interface HandlerDeps {
  repo: OrderBatchPlanningRepo;
  now?: () => number;
}

export interface HandlerResult {
  plan: BatchPlan;
  lines: OrderLine[];
}

export function createOrderBatchPlanningHandler(deps: HandlerDeps) {
  const inFlight = new Map<string, Promise<HandlerResult>>();
  const now = deps.now ?? (() => Date.now());

  return async function handle(query: BatchPlanningQuery): Promise<HandlerResult> {
    validateQuery(query);
    const key = `${query.maxBatchSize}::${query.sku ?? ''}`;
    const existing = inFlight.get(key);
    if (existing) {
      // 幂等：相同入参的并发/重复提交复用同一结果
      return existing;
    }
    const task = (async (): Promise<HandlerResult> => {
      const lines = await deps.repo.fetchOrderLines(query);
      const plan = buildBatchPlan(lines, query.maxBatchSize);
      plan.planId = `PLAN-${now()}`;
      return { plan, lines };
    })();
    inFlight.set(key, task);
    try {
      return await task;
    } finally {
      inFlight.delete(key);
    }
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface OrderBatchPlanningPageProps {
  /** 可注入的 HTTP 客户端，默认使用真实 fetch 客户端 */
  http?: HttpClient;
}

export function OrderBatchPlanningPage(props: OrderBatchPlanningPageProps): React.ReactElement {
  const http = props.http ?? defaultHttpClient;
  const handler = useMemo(() => {
    const repo = createOrderBatchPlanningRepo(http);
    return createOrderBatchPlanningHandler({ repo });
  }, [http]);

  const [maxBatchSize, setMaxBatchSize] = useState<number>(50);
  const [sku, setSku] = useState<string>('');
  const [plan, setPlan] = useState<BatchPlan | null>(null);
  const paged = usePagedRows(plan ? plan.batches : [], 20);
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const run = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const query: BatchPlanningQuery = { maxBatchSize };
      if (sku.trim().length > 0) {
        query.sku = sku.trim();
      }
      const result = await handler(query);
      setPlan(result.plan);
      setLines(result.lines);
    } catch (err) {
      if (err instanceof AppError) {
        setError(`${err.code}: ${err.message}`);
      } else {
        setError(`E_UNKNOWN: ${String(err)}`);
      }
      setPlan(null);
      setLines([]);
    } finally {
      setLoading(false);
    }
  }, [handler, maxBatchSize, sku]);

  useEffect(() => {
    void run();
    // 首次挂载自动预览
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page-order-batch-planning" data-testid="page-order-batch-planning">
      <ProtoPage
        eyebrow="SO-06 / 分批确认"
        title="预览订单分批安排"
        hint={
          <>
            按优先级与交期对订单行进行分批预览。数据口径：<code>khddnr</code> 订单行（数量 = 订货数 <code>dhsl</code>）×
            <code>khddml</code> 交期（<code>jhsj</code>）；老库无优先级概念，priority 统一 0（排序退化为按交期）；
            无交期行被诚实排除（<code>excludedNoDueDate</code> 计数）。
          </>
        }
        tabs={[
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '订单分批排产（本步骤）', path: '/order/batch-planning', current: true },
          { label: '订单链路走查', path: '/order/link-audit' },
          { label: '改单影响预览', path: '/order/change-preview' },
        ]}
        stepLabel={{ title: '订单承诺链', note: '需求 → 报价 → 分批确认 → 履约 → 结算' }}
        steps={[
          { title: '需求确认', owner: '销售 / 客户', state: 'done' },
          { title: '报价确认', owner: '销售 / 财务', state: 'done' },
          { title: '分批确认', owner: '销售 / 计划', state: 'current' },
          { title: '交付履约', owner: '计划 / 车间' },
          { title: '结算关闭', owner: '财务' },
        ]}
      >
        <ProtoSection title="预览参数" bleed={false} meta="只读预览 · 不落库">
      <section className="filter-bar" aria-label="查询条件">
        <label>
          单批最大数量
          <input
            type="number"
            min={1}
            step={1}
            value={maxBatchSize}
            data-testid="input-max-batch-size"
            onChange={(e) => setMaxBatchSize(Number(e.target.value))}
          />
        </label>
        <label>
          SKU（可选）
          <input
            type="text"
            value={sku}
            data-testid="input-sku"
            onChange={(e) => setSku(e.target.value)}
          />
        </label>
        <button type="button" onClick={() => void run()} disabled={loading} data-testid="btn-preview">
          {loading ? '计算中…' : '预览分批'}
        </button>
      </section>
        </ProtoSection>

      {error.length > 0 && (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      )}

      <ProtoSection title="本次预览" bleed={false} meta="订单行 / 批次 / 计划号">
      <section className="summary" aria-label="汇总">
        <span data-testid="summary-lines">订单行：{lines.length}</span>
        <span data-testid="summary-batches">批次数：{plan ? plan.batches.length : 0}</span>
        {plan && <span data-testid="summary-plan-id">计划号：{plan.planId}</span>}
      </section>
      </ProtoSection>

      <ProtoSection
        title="分批结果"
        meta={plan ? `${plan.batches.length} 批` : '尚未预览'}
        lead={
          <>
            <strong>分批确认才产生承诺</strong>：这一下之后，交期就是公司认的日子；进清单以后这一单归计划和车间，
            销售能看不能改。承诺只有这一个发生点。
          </>
        }
        aside={
          <>
            <small>下一步</small>
            <strong>核对交期与批量</strong>
            <p>预览不落库。确认分批后到订单交付结果看批次明细；改交期先看待改单影响。</p>
            <a className="button" href="#/order/outcome">查看交付结果</a>
          </>
        }
      >
      <section className="batch-table" aria-label="分批结果">
        <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>批次</th>
              <th>订单</th>
              <th>数量</th>
              <th>最早交期</th>
            </tr>
          </thead>
          <tbody>
            {plan && plan.batches.length > 0 ? (
              paged.visible.map((b) => (
                <tr key={b.batchNo} data-testid={`batch-row-${b.batchNo}`}>
                  <td>{b.batchNo}</td>
                  <td>{b.orderIds.join(', ')}</td>
                  <td>{b.totalQuantity}</td>
                  <td>{b.earliestDueDate}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} data-testid="empty-row">
                  {loading ? '加载中…' : '暂无分批结果'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
        <Pager
          page={paged.page}
          pages={paged.pages}
          onChange={paged.setPage}
          total={paged.total}
          size={paged.size}
          unit="批"
          label="分批结果分页"
        />
      </section>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OrderBatchPlanningPage;
