import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.moldRepair — 模具返修与资格 页面
 *
 * 数据来源：真实 HTTP API（T-D2-api-client 提供的类型化客户端约定）
 *  - GET  /api/mold/repair/orders?status=&keyword=   返修工单列表
 *  - GET  /api/mold/repair/qualifications            模具返修资格列表
 *  - POST /api/mold/repair/orders                    创建返修工单（幂等键 idempotencyKey）
 *
 * 本文件内实现 handler（入参校验 + 编排）/ service（业务规则）/ repo（HTTP 访问）三层，
 * 每层都有明确的错误码，便于测试与前端提示。
 */

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------
export const MoldRepairErrorCode = {
  INVALID_PARAM: 'MOLD_REPAIR_INVALID_PARAM',
  DUPLICATE_SUBMIT: 'MOLD_REPAIR_DUPLICATE_SUBMIT',
  NETWORK_ERROR: 'MOLD_REPAIR_NETWORK_ERROR',
  SERVER_ERROR: 'MOLD_REPAIR_SERVER_ERROR',
} as const;

export type MoldRepairErrorCodeType =
  (typeof MoldRepairErrorCode)[keyof typeof MoldRepairErrorCode];

export class MoldRepairError extends Error {
  public readonly code: MoldRepairErrorCodeType;
  public readonly status?: number;

  constructor(code: MoldRepairErrorCodeType, message: string, status?: number) {
    super(message);
    this.name = 'MoldRepairError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 领域类型
// ---------------------------------------------------------------------------
export type RepairOrderStatus = 'pending' | 'in_progress' | 'done' | 'rejected';

export interface RepairOrder {
  id: string;
  moldCode: string;
  moldName: string;
  status: RepairOrderStatus;
  applicant: string;
  createdAt: string;
  remark?: string;
}

export interface RepairQualification {
  id: string;
  moldCode: string;
  moldName: string;
  qualified: boolean;
  validUntil: string;
  inspector: string;
}

export interface CreateRepairOrderInput {
  moldCode: string;
  applicant: string;
  remark?: string;
  idempotencyKey: string;
}

export interface ListRepairOrdersQuery {
  status?: RepairOrderStatus;
  keyword?: string;
}

// ---------------------------------------------------------------------------
// repo 层：HTTP 访问（接真 API，不 mock）
// ---------------------------------------------------------------------------
export interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/mold/repair';

export class MoldRepairRepo {
  constructor(private readonly http: HttpClient) {}

  async listOrders(query: ListRepairOrdersQuery): Promise<RepairOrder[]> {
    const params = new URLSearchParams();
    if (query.status) params.set('status', query.status);
    if (query.keyword) params.set('keyword', query.keyword);
    const qs = params.toString();
    const url = qs ? `${API_BASE}/orders?${qs}` : `${API_BASE}/orders`;
    return this.http.get<RepairOrder[]>(url);
  }

  async listQualifications(): Promise<RepairQualification[]> {
    return this.http.get<RepairQualification[]>(`${API_BASE}/qualifications`);
  }

  async createOrder(input: CreateRepairOrderInput): Promise<RepairOrder> {
    return this.http.post<RepairOrder>(`${API_BASE}/orders`, input);
  }
}

// ---------------------------------------------------------------------------
// service 层：业务规则 + 幂等
// ---------------------------------------------------------------------------
export class MoldRepairService {
  private readonly submittedKeys = new Set<string>();

  constructor(private readonly repo: MoldRepairRepo) {}

  async fetchOrders(query: ListRepairOrdersQuery): Promise<RepairOrder[]> {
    return this.repo.listOrders(query);
  }

  async fetchQualifications(): Promise<RepairQualification[]> {
    return this.repo.listQualifications();
  }

  async submitOrder(input: CreateRepairOrderInput): Promise<RepairOrder> {
    if (this.submittedKeys.has(input.idempotencyKey)) {
      throw new MoldRepairError(
        MoldRepairErrorCode.DUPLICATE_SUBMIT,
        `重复提交：幂等键 ${input.idempotencyKey} 已使用`,
      );
    }
    this.submittedKeys.add(input.idempotencyKey);
    try {
      return await this.repo.createOrder(input);
    } catch (err) {
      // 提交失败允许重试：释放幂等键
      this.submittedKeys.delete(input.idempotencyKey);
      throw err;
    }
  }
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------
export interface MoldRepairHandlerDeps {
  http: HttpClient;
}

export interface MoldRepairHandler {
  listOrders(query: ListRepairOrdersQuery): Promise<RepairOrder[]>;
  listQualifications(): Promise<RepairQualification[]>;
  createOrder(input: CreateRepairOrderInput): Promise<RepairOrder>;
}

const VALID_STATUS: ReadonlySet<string> = new Set([
  'pending',
  'in_progress',
  'done',
  'rejected',
]);

function assertNonEmpty(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new MoldRepairError(
      MoldRepairErrorCode.INVALID_PARAM,
      `参数非法：${field} 不能为空`,
    );
  }
  return value.trim();
}

export function createMoldRepairHandler(deps: MoldRepairHandlerDeps): MoldRepairHandler {
  const service = new MoldRepairService(new MoldRepairRepo(deps.http));

  return {
    async listOrders(query) {
      const normalized: ListRepairOrdersQuery = {};
      if (query.status !== undefined) {
        if (!VALID_STATUS.has(query.status)) {
          throw new MoldRepairError(
            MoldRepairErrorCode.INVALID_PARAM,
            `参数非法：status=${String(query.status)} 不在允许范围`,
          );
        }
        normalized.status = query.status;
      }
      if (query.keyword !== undefined) {
        if (typeof query.keyword !== 'string') {
          throw new MoldRepairError(
            MoldRepairErrorCode.INVALID_PARAM,
            '参数非法：keyword 必须为字符串',
          );
        }
        const kw = query.keyword.trim();
        if (kw.length > 64) {
          throw new MoldRepairError(
            MoldRepairErrorCode.INVALID_PARAM,
            '参数非法：keyword 长度不能超过 64',
          );
        }
        if (kw.length > 0) normalized.keyword = kw;
      }
      return service.fetchOrders(normalized);
    },

    async listQualifications() {
      return service.fetchQualifications();
    },

    async createOrder(input) {
      const moldCode = assertNonEmpty(input.moldCode, 'moldCode');
      const applicant = assertNonEmpty(input.applicant, 'applicant');
      const idempotencyKey = assertNonEmpty(input.idempotencyKey, 'idempotencyKey');
      let remark: string | undefined;
      if (input.remark !== undefined) {
        if (typeof input.remark !== 'string') {
          throw new MoldRepairError(
            MoldRepairErrorCode.INVALID_PARAM,
            '参数非法：remark 必须为字符串',
          );
        }
        const r = input.remark.trim();
        if (r.length > 200) {
          throw new MoldRepairError(
            MoldRepairErrorCode.INVALID_PARAM,
            '参数非法：remark 长度不能超过 200',
          );
        }
        if (r.length > 0) remark = r;
      }
      return service.submitOrder({ moldCode, applicant, remark, idempotencyKey });
    },
  };
}

// ---------------------------------------------------------------------------
// 默认 HTTP 客户端：基于 fetch 的真实实现（由 shell/preload 注入 baseUrl 亦可）
// ---------------------------------------------------------------------------
export function createFetchHttpClient(baseUrl = ''): HttpClient {
  const join = (url: string): string =>
    url.startsWith('http') ? url : `${baseUrl}${url}`;

  const handle = async <T,>(res: Response): Promise<T> => {
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new MoldRepairError(
        MoldRepairErrorCode.SERVER_ERROR,
        `服务端错误 ${res.status}: ${text || res.statusText}`,
        res.status,
      );
    }
    return (await res.json()) as T;
  };

  return {
    async get<T>(url: string): Promise<T> {
      let res: Response;
      try {
        res = await fetch(join(url), { method: 'GET', headers: { Accept: 'application/json' } });
      } catch (err) {
        throw new MoldRepairError(
          MoldRepairErrorCode.NETWORK_ERROR,
          `网络错误：${(err as Error).message}`,
        );
      }
      return handle<T>(res);
    },
    async post<T>(url: string, body: unknown): Promise<T> {
      let res: Response;
      try {
        res = await fetch(join(url), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(body),
        });
      } catch (err) {
        throw new MoldRepairError(
          MoldRepairErrorCode.NETWORK_ERROR,
          `网络错误：${(err as Error).message}`,
        );
      }
      return handle<T>(res);
    },
  };
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------
export interface MoldRepairPageProps {
  /** 可注入的 HTTP 客户端（默认使用 fetch 真实现） */
  http?: HttpClient;
  /** 可注入的幂等键生成器（默认基于时间戳+随机） */
  makeIdempotencyKey?: () => string;
}

const defaultMakeKey = (): string =>
  `mr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const STATUS_LABEL: Record<RepairOrderStatus, string> = {
  pending: '待处理',
  in_progress: '返修中',
  done: '已完成',
  rejected: '已驳回',
};

export const MoldRepairPage: React.FC<MoldRepairPageProps> = ({
  http,
  makeIdempotencyKey = defaultMakeKey,
}) => {
  const client = useMemo<HttpClient>(() => http ?? createFetchHttpClient(), [http]);
  const handler = useMemo(() => createMoldRepairHandler({ http: client }), [client]);

  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [qualifications, setQualifications] = useState<RepairQualification[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | RepairOrderStatus>('');
  const [keyword, setKeyword] = useState('');
  const [moldCode, setMoldCode] = useState('');
  const [applicant, setApplicant] = useState('');
  const [remark, setRemark] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query: ListRepairOrdersQuery = {};
      if (statusFilter) query.status = statusFilter;
      if (keyword.trim()) query.keyword = keyword.trim();
      const [orderList, qualList] = await Promise.all([
        handler.listOrders(query),
        handler.listQualifications(),
      ]);
      setOrders(orderList);
      setQualifications(qualList);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [handler, statusFilter, keyword]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setNotice(null);
      try {
        const created = await handler.createOrder({
          moldCode,
          applicant,
          remark,
          idempotencyKey: makeIdempotencyKey(),
        });
        setNotice(`返修工单已创建：${created.id}`);
        setMoldCode('');
        setApplicant('');
        setRemark('');
        await reload();
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [handler, moldCode, applicant, remark, makeIdempotencyKey, reload],
  );

  return (
    <div className="mold-repair-page" data-testid="mold-repair-page">
      <header className="mold-repair-page__header">
        <h1>模具返修与资格</h1>
        <p className="mold-repair-page__subtitle">查看模具返修工单与返修资格状态</p>
      </header>

      <section className="mold-repair-page__filters" aria-label="筛选">
        <label>
          状态
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as '' | RepairOrderStatus)}
          >
            <option value="">全部</option>
            <option value="pending">待处理</option>
            <option value="in_progress">返修中</option>
            <option value="done">已完成</option>
            <option value="rejected">已驳回</option>
          </select>
        </label>
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="模具编号 / 名称"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <button type="button" onClick={() => void reload()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div className="mold-repair-page__error" role="alert">
          {error}
        </div>
      ) : null}
      {notice ? <div className="mold-repair-page__notice">{notice}</div> : null}

      <section className="mold-repair-page__orders" aria-label="返修工单">
        <h2>返修工单</h2>
        <table>
          <thead>
            <tr>
              <th>工单号</th>
              <th>模具编号</th>
              <th>模具名称</th>
              <th>状态</th>
              <th>申请人</th>
              <th>创建时间</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6}>暂无返修工单</td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{o.moldCode}</td>
                  <td>{o.moldName}</td>
                  <td>{STATUS_LABEL[o.status] ?? o.status}</td>
                  <td>{o.applicant}</td>
                  <td>{o.createdAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="mold-repair-page__qualifications" aria-label="返修资格">
        <h2>返修资格</h2>
        <table>
          <thead>
            <tr>
              <th>模具编号</th>
              <th>模具名称</th>
              <th>是否具备资格</th>
              <th>有效期至</th>
              <th>检验员</th>
            </tr>
          </thead>
          <tbody>
            {qualifications.length === 0 ? (
              <tr>
                <td colSpan={5}>暂无资格记录</td>
              </tr>
            ) : (
              qualifications.map((q) => (
                <tr key={q.id}>
                  <td>{q.moldCode}</td>
                  <td>{q.moldName}</td>
                  <td>{q.qualified ? '具备' : '不具备'}</td>
                  <td>{q.validUntil}</td>
                  <td>{q.inspector}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <section className="mold-repair-page__create" aria-label="新建返修工单">
        <h2>新建返修工单</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            模具编号
            <input
              type="text"
              value={moldCode}
              onChange={(e) => setMoldCode(e.target.value)}
              required
            />
          </label>
          <label>
            申请人
            <input
              type="text"
              value={applicant}
              onChange={(e) => setApplicant(e.target.value)}
              required
            />
          </label>
          <label>
            备注
            <textarea value={remark} onChange={(e) => setRemark(e.target.value)} />
          </label>
          <button type="submit">提交</button>
        </form>
      </section>
    </div>
  );
};

export default MoldRepairPage;
