import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.salesTaskRoute —— 从客户需求到销售订单（TNET / page 域）
 *
 * 页面职责：
 *  - 展示「客户需求 → 销售任务 → 销售订单」的链路看板
 *  - 通过类型化 HTTP 客户端（T-D2-api-client）接真 API，不做任何 mock
 *  - 提供创建销售任务 / 转销售订单的操作入口，含输入校验与错误码提示
 */

export type SalesTaskStatus = 'draft' | 'confirmed' | 'ordered' | 'cancelled';

export interface SalesTaskRouteItem {
  id: string;
  customerName: string;
  demandNo: string;
  taskNo: string;
  orderNo: string | null;
  status: SalesTaskStatus;
  amount: number;
  updatedAt: string;
}

export interface SalesTaskRouteListResult {
  items: SalesTaskRouteItem[];
  total: number;
}

export interface CreateSalesTaskInput {
  customerName: string;
  demandNo: string;
  amount: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export const API_BASE = '/api/tnet/page/salesTaskRoute';

export const ERROR_CODES = {
  INVALID_PARAM: 'E_INVALID_PARAM',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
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

/** 入参校验：客户名 / 需求单号 / 金额 */
export function validateCreateInput(input: CreateSalesTaskInput): void {
  if (!input || typeof input !== 'object') {
    throw new SalesTaskRouteError(ERROR_CODES.INVALID_PARAM, '入参不能为空');
  }
  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : '';
  if (customerName.length === 0 || customerName.length > 64) {
    throw new SalesTaskRouteError(ERROR_CODES.INVALID_PARAM, '客户名称长度需在 1~64 之间');
  }
  const demandNo = typeof input.demandNo === 'string' ? input.demandNo.trim() : '';
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(demandNo)) {
    throw new SalesTaskRouteError(ERROR_CODES.INVALID_PARAM, '需求单号需为 4~32 位字母数字下划线');
  }
  if (typeof input.amount !== 'number' || !Number.isFinite(input.amount) || input.amount <= 0) {
    throw new SalesTaskRouteError(ERROR_CODES.INVALID_PARAM, '金额必须为正数');
  }
}

/** 幂等键：同一客户 + 需求单号视为同一次提交 */
export function buildIdempotencyKey(input: CreateSalesTaskInput): string {
  return `${input.customerName.trim()}::${input.demandNo.trim()}`;
}

/** 业务层：查询链路列表 */
export async function fetchSalesTaskRoutes(
  client: TypedHttpClient,
  keyword: string,
): Promise<SalesTaskRouteListResult> {
  try {
    const query: Record<string, string | number> = { page: 1, pageSize: 50 };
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

/** 业务层：创建销售任务（带幂等保护） */
export async function createSalesTask(
  client: TypedHttpClient,
  input: CreateSalesTaskInput,
  submittedKeys: Set<string>,
): Promise<SalesTaskRouteItem> {
  validateCreateInput(input);
  const key = buildIdempotencyKey(input);
  if (submittedKeys.has(key)) {
    throw new SalesTaskRouteError(ERROR_CODES.DUPLICATE_SUBMIT, '该需求已提交，请勿重复提交');
  }
  submittedKeys.add(key);
  try {
    return await client.post<SalesTaskRouteItem>(`${API_BASE}/create`, {
      customerName: input.customerName.trim(),
      demandNo: input.demandNo.trim(),
      amount: input.amount,
      idempotencyKey: key,
    });
  } catch (err) {
    submittedKeys.delete(key);
    throw normalizeError(err);
  }
}

/** 业务层：销售任务转销售订单 */
export async function convertToOrder(
  client: TypedHttpClient,
  taskId: string,
): Promise<SalesTaskRouteItem> {
  if (typeof taskId !== 'string' || taskId.trim().length === 0) {
    throw new SalesTaskRouteError(ERROR_CODES.INVALID_PARAM, '任务 ID 不能为空');
  }
  try {
    return await client.post<SalesTaskRouteItem>(`${API_BASE}/convert`, { taskId: taskId.trim() });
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
  draft: '草稿',
  confirmed: '已确认',
  ordered: '已下单',
  cancelled: '已取消',
};

export function SalesTaskRoutePage({ client }: SalesTaskRoutePageProps): React.ReactElement {
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<SalesTaskRouteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [demandNo, setDemandNo] = useState('');
  const [amount, setAmount] = useState('');
  const submittedKeys = useMemo(() => new Set<string>(), []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSalesTaskRoutes(client, keyword);
      setItems(result.items);
    } catch (err) {
      const e = normalizeError(err);
      setError(`[${e.code}] ${e.message}`);
    } finally {
      setLoading(false);
    }
  }, [client, keyword]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onCreate = useCallback(async () => {
    setError(null);
    try {
      const created = await createSalesTask(
        client,
        { customerName, demandNo, amount: Number(amount) },
        submittedKeys,
      );
      setItems((prev) => [created, ...prev]);
      setCustomerName('');
      setDemandNo('');
      setAmount('');
    } catch (err) {
      const e = normalizeError(err);
      setError(`[${e.code}] ${e.message}`);
    }
  }, [client, customerName, demandNo, amount, submittedKeys]);

  const onConvert = useCallback(
    async (taskId: string) => {
      setError(null);
      try {
        const updated = await convertToOrder(client, taskId);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } catch (err) {
        const e = normalizeError(err);
        setError(`[${e.code}] ${e.message}`);
      }
    },
    [client],
  );

  return (
    <div className="sales-task-route-page" data-testid="sales-task-route-page">
      <header className="sales-task-route-page__header">
        <h2>从客户需求到销售订单</h2>
        <div className="sales-task-route-page__search">
          <input
            aria-label="搜索"
            placeholder="客户 / 需求单号 / 任务号"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="button" onClick={() => void reload()} disabled={loading}>
            {loading ? '查询中…' : '查询'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="sales-task-route-page__error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      <section className="sales-task-route-page__create">
        <h3>新建销售任务</h3>
        <input
          aria-label="客户名称"
          placeholder="客户名称"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
        />
        <input
          aria-label="需求单号"
          placeholder="需求单号"
          value={demandNo}
          onChange={(e) => setDemandNo(e.target.value)}
        />
        <input
          aria-label="金额"
          placeholder="金额"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <button type="button" onClick={() => void onCreate()}>
          提交
        </button>
      </section>

      <table className="sales-task-route-page__table">
        <thead>
          <tr>
            <th>客户</th>
            <th>需求单号</th>
            <th>销售任务</th>
            <th>销售订单</th>
            <th>状态</th>
            <th>金额</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7}>暂无数据</td>
            </tr>
          ) : (
            items.map((it) => (
              <tr key={it.id} data-testid={`row-${it.id}`}>
                <td>{it.customerName}</td>
                <td>{it.demandNo}</td>
                <td>{it.taskNo}</td>
                <td>{it.orderNo ?? '-'}</td>
                <td>{STATUS_LABEL[it.status]}</td>
                <td>{it.amount.toFixed(2)}</td>
                <td>
                  <button
                    type="button"
                    disabled={it.status === 'ordered' || it.status === 'cancelled'}
                    onClick={() => void onConvert(it.id)}
                  >
                    转销售订单
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default SalesTaskRoutePage;
