import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-orderHandoff
 * 页面：分批交付与岗位交接（模块 TNET / 域 page）
 *
 * 说明：
 * - 本文件同时承载 handler（入参校验 + 编排）、service（业务规则）、repo（数据访问）。
 * - 数据访问通过注入的 HTTP 客户端（T-D2-api-client 的类型化客户端）接真 API，不做 mock。
 * - 所有对外错误均带明确错误码。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type HandoffBatchStatus = 'PENDING' | 'IN_PROGRESS' | 'HANDED_OVER' | 'COMPLETED';

export interface HandoffBatch {
  batchId: string;
  orderId: string;
  batchNo: number;
  quantity: number;
  status: HandoffBatchStatus;
  fromPost: string;
  toPost: string;
  operatorId: string;
  updatedAt: string;
}

export interface HandoffListQuery {
  orderId: string;
  page?: number;
  pageSize?: number;
}

export interface HandoffListResult {
  items: HandoffBatch[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HandoffCreateInput {
  orderId: string;
  batchNo: number;
  quantity: number;
  fromPost: string;
  toPost: string;
  operatorId: string;
  requestId: string;
}

export interface HandoffCreateResult {
  batch: HandoffBatch;
  idempotent: boolean;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export type HandoffErrorCode =
  | 'E_INVALID_ORDER_ID'
  | 'E_INVALID_BATCH_NO'
  | 'E_INVALID_QUANTITY'
  | 'E_INVALID_POST'
  | 'E_INVALID_OPERATOR'
  | 'E_INVALID_REQUEST_ID'
  | 'E_INVALID_PAGE'
  | 'E_DUPLICATE_REQUEST'
  | 'E_NETWORK';

export class HandoffError extends Error {
  public readonly code: HandoffErrorCode;

  constructor(code: HandoffErrorCode, message: string) {
    super(message);
    this.name = 'HandoffError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 校验工具
// ---------------------------------------------------------------------------

const ORDER_ID_RE = /^[A-Za-z0-9_-]{4,64}$/;
const POST_RE = /^[A-Za-z0-9_-]{2,32}$/;
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

function assertNonEmptyString(value: unknown, code: HandoffErrorCode, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HandoffError(code, `${field} 不能为空`);
  }
  return value.trim();
}

function assertPositiveInt(value: unknown, code: HandoffErrorCode, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new HandoffError(code, `${field} 必须为正整数`);
  }
  return value;
}

// ---------------------------------------------------------------------------
// handler：入参校验 + 编排
// ---------------------------------------------------------------------------

export function validateListQuery(raw: unknown): HandoffListQuery {
  if (typeof raw !== 'object' || raw === null) {
    throw new HandoffError('E_INVALID_ORDER_ID', '查询参数必须为对象');
  }
  const obj = raw as Record<string, unknown>;
  const orderId = assertNonEmptyString(obj.orderId, 'E_INVALID_ORDER_ID', 'orderId');
  if (!ORDER_ID_RE.test(orderId)) {
    throw new HandoffError('E_INVALID_ORDER_ID', 'orderId 格式非法');
  }
  const page = obj.page === undefined ? 1 : assertPositiveInt(obj.page, 'E_INVALID_PAGE', 'page');
  const pageSize =
    obj.pageSize === undefined ? 20 : assertPositiveInt(obj.pageSize, 'E_INVALID_PAGE', 'pageSize');
  if (pageSize > 200) {
    throw new HandoffError('E_INVALID_PAGE', 'pageSize 不得超过 200');
  }
  return { orderId, page, pageSize };
}

export function validateCreateInput(raw: unknown): HandoffCreateInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new HandoffError('E_INVALID_ORDER_ID', '提交参数必须为对象');
  }
  const obj = raw as Record<string, unknown>;
  const orderId = assertNonEmptyString(obj.orderId, 'E_INVALID_ORDER_ID', 'orderId');
  if (!ORDER_ID_RE.test(orderId)) {
    throw new HandoffError('E_INVALID_ORDER_ID', 'orderId 格式非法');
  }
  const batchNo = assertPositiveInt(obj.batchNo, 'E_INVALID_BATCH_NO', 'batchNo');
  const quantity = assertPositiveInt(obj.quantity, 'E_INVALID_QUANTITY', 'quantity');
  const fromPost = assertNonEmptyString(obj.fromPost, 'E_INVALID_POST', 'fromPost');
  const toPost = assertNonEmptyString(obj.toPost, 'E_INVALID_POST', 'toPost');
  if (!POST_RE.test(fromPost) || !POST_RE.test(toPost)) {
    throw new HandoffError('E_INVALID_POST', '岗位编码格式非法');
  }
  if (fromPost === toPost) {
    throw new HandoffError('E_INVALID_POST', '交接前后岗位不能相同');
  }
  const operatorId = assertNonEmptyString(obj.operatorId, 'E_INVALID_OPERATOR', 'operatorId');
  const requestId = assertNonEmptyString(obj.requestId, 'E_INVALID_REQUEST_ID', 'requestId');
  if (!REQUEST_ID_RE.test(requestId)) {
    throw new HandoffError('E_INVALID_REQUEST_ID', 'requestId 格式非法');
  }
  return { orderId, batchNo, quantity, fromPost, toPost, operatorId, requestId };
}

// ---------------------------------------------------------------------------
// repo：数据访问（接真 API）
// ---------------------------------------------------------------------------

export interface HandoffRepo {
  list(query: HandoffListQuery): Promise<HandoffListResult>;
  create(input: HandoffCreateInput): Promise<HandoffCreateResult>;
}

export function createHandoffRepo(http: HttpClient): HandoffRepo {
  return {
    async list(query: HandoffListQuery): Promise<HandoffListResult> {
      try {
        return await http.get<HandoffListResult>('/tnet/page/orderHandoff/list', {
          orderId: query.orderId,
          page: query.page,
          pageSize: query.pageSize,
        });
      } catch (err) {
        throw new HandoffError('E_NETWORK', `查询交接批次失败: ${(err as Error).message}`);
      }
    },
    async create(input: HandoffCreateInput): Promise<HandoffCreateResult> {
      try {
        return await http.post<HandoffCreateResult>('/tnet/page/orderHandoff/create', input);
      } catch (err) {
        const message = (err as Error).message ?? '';
        if (message.includes('DUPLICATE')) {
          throw new HandoffError('E_DUPLICATE_REQUEST', '重复提交：该 requestId 已处理');
        }
        throw new HandoffError('E_NETWORK', `提交交接批次失败: ${message}`);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// service：业务规则
// ---------------------------------------------------------------------------

export interface HandoffService {
  loadBatches(rawQuery: unknown): Promise<HandoffListResult>;
  submitHandoff(rawInput: unknown): Promise<HandoffCreateResult>;
}

export function createHandoffService(repo: HandoffRepo): HandoffService {
  const seenRequestIds = new Set<string>();

  return {
    async loadBatches(rawQuery: unknown): Promise<HandoffListResult> {
      const query = validateListQuery(rawQuery);
      return repo.list(query);
    },
    async submitHandoff(rawInput: unknown): Promise<HandoffCreateResult> {
      const input = validateCreateInput(rawInput);
      if (seenRequestIds.has(input.requestId)) {
        throw new HandoffError('E_DUPLICATE_REQUEST', '重复提交：该 requestId 已处理');
      }
      const result = await repo.create(input);
      seenRequestIds.add(input.requestId);
      return result;
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface OrderHandoffPageProps {
  http: HttpClient;
}

const STATUS_LABEL: Record<HandoffBatchStatus, string> = {
  PENDING: '待交接',
  IN_PROGRESS: '交接中',
  HANDED_OVER: '已交接',
  COMPLETED: '已完成',
};

export function OrderHandoffPage(props: OrderHandoffPageProps): React.ReactElement {
  const { http } = props;
  const service = useMemo(() => createHandoffService(createHandoffRepo(http)), [http]);

  const [orderId, setOrderId] = useState<string>('');
  const [items, setItems] = useState<HandoffBatch[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const [batchNo, setBatchNo] = useState<string>('1');
  const [quantity, setQuantity] = useState<string>('1');
  const [fromPost, setFromPost] = useState<string>('PICK');
  const [toPost, setToPost] = useState<string>('PACK');
  const [operatorId, setOperatorId] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await service.loadBatches({ orderId, page: 1, pageSize: 20 });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError((err as HandoffError).code + ': ' + (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [service, orderId]);

  useEffect(() => {
    if (orderId.trim().length === 0) {
      return;
    }
    void load();
  }, [load, orderId]);

  const submit = useCallback(async (): Promise<void> => {
    setError('');
    setNotice('');
    try {
      const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const result = await service.submitHandoff({
        orderId,
        batchNo: Number(batchNo),
        quantity: Number(quantity),
        fromPost,
        toPost,
        operatorId,
        requestId,
      });
      setNotice(result.idempotent ? '已存在相同交接记录（幂等返回）' : '交接批次提交成功');
      await load();
    } catch (err) {
      setError((err as HandoffError).code + ': ' + (err as Error).message);
    }
  }, [service, orderId, batchNo, quantity, fromPost, toPost, operatorId, load]);

  return (
    <div className="page-order-handoff" data-testid="page-order-handoff">
      <header className="page-order-handoff__header">
        <h1>分批交付与岗位交接</h1>
        <p className="page-order-handoff__subtitle">按订单分批交付，并在岗位之间完成交接登记</p>
      </header>

      <section className="page-order-handoff__query" aria-label="查询条件">
        <label>
          订单号
          <input
            type="text"
            value={orderId}
            placeholder="请输入订单号"
            onChange={(e) => setOrderId(e.target.value)}
          />
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error.length > 0 ? (
        <div className="page-order-handoff__error" role="alert">
          {error}
        </div>
      ) : null}
      {notice.length > 0 ? (
        <div className="page-order-handoff__notice" role="status">
          {notice}
        </div>
      ) : null}

      <section className="page-order-handoff__list" aria-label="交接批次列表">
        <div className="page-order-handoff__list-meta">共 {total} 条</div>
        <table>
          <thead>
            <tr>
              <th>批次号</th>
              <th>数量</th>
              <th>状态</th>
              <th>交出岗位</th>
              <th>接收岗位</th>
              <th>操作人</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7}>暂无数据</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.batchId}>
                  <td>{item.batchNo}</td>
                  <td>{item.quantity}</td>
                  <td>{STATUS_LABEL[item.status] ?? item.status}</td>
                  <td>{item.fromPost}</td>
                  <td>{item.toPost}</td>
                  <td>{item.operatorId}</td>
                  <td>{item.updatedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="page-order-handoff__form" aria-label="新建交接批次">
        <h2>新建交接批次</h2>
        <label>
          批次号
          <input type="number" min={1} value={batchNo} onChange={(e) => setBatchNo(e.target.value)} />
        </label>
        <label>
          数量
          <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </label>
        <label>
          交出岗位
          <input type="text" value={fromPost} onChange={(e) => setFromPost(e.target.value)} />
        </label>
        <label>
          接收岗位
          <input type="text" value={toPost} onChange={(e) => setToPost(e.target.value)} />
        </label>
        <label>
          操作人
          <input type="text" value={operatorId} onChange={(e) => setOperatorId(e.target.value)} />
        </label>
        <button type="button" onClick={() => void submit()}>
          提交交接
        </button>
      </section>
    </div>
  );
}

export default OrderHandoffPage;
