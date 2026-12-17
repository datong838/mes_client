import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * H.page.shopObservation —— 现场观察事项（模块 TNET / 域 page）
 *
 * 分层说明（单文件内实现）：
 *  - repo:  通过类型化 HTTP 客户端访问真实后端 API（不 mock）
 *  - service: 业务规则（校验、去重、状态流转）
 *  - handler: 入参校验 + 编排 + 错误码
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ObservationStatus = 'open' | 'in_progress' | 'closed';

export interface ShopObservation {
  id: string;
  shopId: string;
  title: string;
  detail: string;
  status: ObservationStatus;
  observer: string;
  observedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateObservationInput {
  shopId: string;
  title: string;
  detail: string;
  observer: string;
  observedAt: string;
}

export interface ListObservationQuery {
  shopId?: string;
  status?: ObservationStatus;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface ListObservationResult {
  items: ShopObservation[];
  total: number;
  page: number;
  pageSize: number;
}

/** 统一错误码 */
export type ObservationErrorCode =
  | 'INVALID_ARGUMENT'
  | 'DUPLICATE_SUBMISSION'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class ObservationError extends Error {
  readonly code: ObservationErrorCode;
  readonly status: number;

  constructor(code: ObservationErrorCode, message: string, status = 400) {
    super(message);
    this.name = 'ObservationError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（与 T-D2-api-client 约定一致的最小接口）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
}

const API_BASE = '/api/tnet/shop-observations';

/** 默认客户端：基于 fetch 的真实 HTTP 调用 */
export function createFetchHttpClient(fetchImpl: typeof fetch = fetch): HttpClient {
  async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetchImpl(url, {
        method,
        headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      throw new ObservationError('NETWORK_ERROR', `网络请求失败: ${(err as Error).message}`, 0);
    }
    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try {
        const payload = (await res.json()) as { message?: string; code?: string };
        if (payload && typeof payload.message === 'string') message = payload.message;
      } catch {
        /* 忽略非 JSON 响应体 */
      }
      throw new ObservationError('SERVER_ERROR', message, res.status);
    }
    return (await res.json()) as T;
  }

  return {
    get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const params = new URLSearchParams();
      if (query) {
        for (const [k, v] of Object.entries(query)) {
          if (v !== undefined && v !== '') params.set(k, String(v));
        }
      }
      const qs = params.toString();
      return request<T>('GET', qs ? `${path}?${qs}` : path);
    },
    post<T>(path: string, body: unknown): Promise<T> {
      return request<T>('POST', path, body);
    },
    patch<T>(path: string, body: unknown): Promise<T> {
      return request<T>('PATCH', path, body);
    },
  };
}

// ---------------------------------------------------------------------------
// repo 层：数据访问
// ---------------------------------------------------------------------------

export interface ObservationRepo {
  list(query: ListObservationQuery): Promise<ListObservationResult>;
  create(input: CreateObservationInput): Promise<ShopObservation>;
  updateStatus(id: string, status: ObservationStatus): Promise<ShopObservation>;
}

export function createObservationRepo(http: HttpClient): ObservationRepo {
  return {
    async list(query) {
      const raw = await http.get<ListObservationResult>(API_BASE, {
        shopId: query.shopId,
        status: query.status,
        keyword: query.keyword,
        page: query.page,
        pageSize: query.pageSize,
      });
      return {
        items: Array.isArray(raw.items) ? raw.items : [],
        total: typeof raw.total === 'number' ? raw.total : 0,
        page: typeof raw.page === 'number' ? raw.page : 1,
        pageSize: typeof raw.pageSize === 'number' ? raw.pageSize : 20,
      };
    },
    async create(input) {
      return http.post<ShopObservation>(API_BASE, input);
    },
    async updateStatus(id, status) {
      return http.patch<ShopObservation>(`${API_BASE}/${encodeURIComponent(id)}`, { status });
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务规则
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<ObservationStatus, string> = {
  open: '待处理',
  in_progress: '处理中',
  closed: '已关闭',
};

export function statusLabel(status: ObservationStatus): string {
  return STATUS_LABEL[status] ?? status;
}

/** 幂等键：同一门店 + 标题 + 观察时间视为同一条提交 */
export function buildIdempotencyKey(input: CreateObservationInput): string {
  return [input.shopId.trim(), input.title.trim(), input.observedAt.trim()].join('|');
}

export function validateCreateInput(input: CreateObservationInput): void {
  if (!input.shopId || !input.shopId.trim()) {
    throw new ObservationError('INVALID_ARGUMENT', '门店 ID 不能为空');
  }
  if (!input.title || input.title.trim().length < 2) {
    throw new ObservationError('INVALID_ARGUMENT', '观察事项标题至少 2 个字符');
  }
  if (input.title.trim().length > 120) {
    throw new ObservationError('INVALID_ARGUMENT', '观察事项标题不能超过 120 个字符');
  }
  if (!input.detail || !input.detail.trim()) {
    throw new ObservationError('INVALID_ARGUMENT', '观察详情不能为空');
  }
  if (!input.observer || !input.observer.trim()) {
    throw new ObservationError('INVALID_ARGUMENT', '观察人不能为空');
  }
  if (!input.observedAt || Number.isNaN(Date.parse(input.observedAt))) {
    throw new ObservationError('INVALID_ARGUMENT', '观察时间格式非法');
  }
}

export interface ObservationService {
  list(query: ListObservationQuery): Promise<ListObservationResult>;
  submit(input: CreateObservationInput): Promise<ShopObservation>;
  changeStatus(id: string, status: ObservationStatus): Promise<ShopObservation>;
}

export function createObservationService(repo: ObservationRepo): ObservationService {
  const submitted = new Set<string>();

  return {
    async list(query) {
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 20;
      if (!Number.isInteger(page) || page < 1) {
        throw new ObservationError('INVALID_ARGUMENT', 'page 必须为正整数');
      }
      if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
        throw new ObservationError('INVALID_ARGUMENT', 'pageSize 必须在 1~200 之间');
      }
      return repo.list({ ...query, page, pageSize });
    },

    async submit(input) {
      validateCreateInput(input);
      const key = buildIdempotencyKey(input);
      if (submitted.has(key)) {
        throw new ObservationError('DUPLICATE_SUBMISSION', '该观察事项已提交，请勿重复提交', 409);
      }
      const created = await repo.create({
        shopId: input.shopId.trim(),
        title: input.title.trim(),
        detail: input.detail.trim(),
        observer: input.observer.trim(),
        observedAt: new Date(input.observedAt).toISOString(),
      });
      submitted.add(key);
      return created;
    },

    async changeStatus(id, status) {
      if (!id || !id.trim()) {
        throw new ObservationError('INVALID_ARGUMENT', '观察事项 ID 不能为空');
      }
      if (status !== 'open' && status !== 'in_progress' && status !== 'closed') {
        throw new ObservationError('INVALID_ARGUMENT', '非法的状态值');
      }
      return repo.updateStatus(id.trim(), status);
    },
  };
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

export interface ObservationHandler {
  handleList(query: ListObservationQuery): Promise<ListObservationResult>;
  handleSubmit(input: CreateObservationInput): Promise<ShopObservation>;
  handleChangeStatus(id: string, status: ObservationStatus): Promise<ShopObservation>;
}

export function createObservationHandler(service: ObservationService): ObservationHandler {
  return {
    async handleList(query) {
      try {
        return await service.list(query);
      } catch (err) {
        throw normalizeError(err);
      }
    },
    async handleSubmit(input) {
      try {
        return await service.submit(input);
      } catch (err) {
        throw normalizeError(err);
      }
    },
    async handleChangeStatus(id, status) {
      try {
        return await service.changeStatus(id, status);
      } catch (err) {
        throw normalizeError(err);
      }
    },
  };
}

function normalizeError(err: unknown): ObservationError {
  if (err instanceof ObservationError) return err;
  const message = err instanceof Error ? err.message : String(err);
  return new ObservationError('SERVER_ERROR', message, 500);
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ShopObservationPageProps {
  /** 可注入的 HTTP 客户端（默认使用 fetch 真实请求） */
  http?: HttpClient;
  /** 默认门店 ID */
  shopId?: string;
}

const EMPTY_FORM: CreateObservationInput = {
  shopId: '',
  title: '',
  detail: '',
  observer: '',
  observedAt: '',
};

export function ShopObservationPage(props: ShopObservationPageProps): React.ReactElement {
  const http = useMemo(() => props.http ?? createFetchHttpClient(), [props.http]);
  const handler = useMemo(
    () => createObservationHandler(createObservationService(createObservationRepo(http))),
    [http],
  );

  const [items, setItems] = useState<ShopObservation[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<ObservationStatus | ''>('');
  const [form, setForm] = useState<CreateObservationInput>({ ...EMPTY_FORM, shopId: props.shopId ?? '' });
  const [submitting, setSubmitting] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await handler.handleList({
        shopId: props.shopId,
        keyword: keyword.trim() || undefined,
        status: statusFilter || undefined,
        page: 1,
        pageSize: 20,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      setError((err as ObservationError).message);
    } finally {
      setLoading(false);
    }
  }, [handler, keyword, statusFilter, props.shopId]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setSubmitting(true);
      setError('');
      try {
        await handler.handleSubmit(form);
        setForm({ ...EMPTY_FORM, shopId: props.shopId ?? '' });
        await load();
      } catch (err) {
        setError((err as ObservationError).message);
      } finally {
        setSubmitting(false);
      }
    },
    [handler, form, load, props.shopId],
  );

  const onToggleStatus = useCallback(
    async (item: ShopObservation) => {
      const next: ObservationStatus = item.status === 'open' ? 'in_progress' : item.status === 'in_progress' ? 'closed' : 'open';
      setError('');
      try {
        await handler.handleChangeStatus(item.id, next);
        await load();
      } catch (err) {
        setError((err as ObservationError).message);
      }
    },
    [handler, load],
  );

  return (
    <div className="page-shop-observation" data-testid="page-shop-observation">
      <ProtoPage
        eyebrow="PROD-12 / 现场观察事项"
        title="现场观察事项"
        hint={
          <>
            现场看到的问题（安全、5S、工艺执行）登记到这里，按待处理 → 处理中 → 已关闭流转。
            <strong>关闭要有处置说明</strong>，否则同一个问题下次还会被记一遍。
          </>
        }
        tabs={[
          { label: '现场观察事项（本步骤）', path: '/page/shop-observation', current: true },
          { label: '本班工序卡', path: '/page/shop-floor' },
          { label: '班组产出与工时', path: '/more/shift-task-progress' },
          { label: '班次交接', path: '/more/shift-handoff' },
        ]}
        steps={[
          { title: '开工前核对', owner: '班组长' },
          { title: '领料备产', owner: '班组' },
          { title: '按卡生产', owner: '操作工', state: 'current' },
          { title: '报工交接', owner: '班组长' },
          { title: '产出汇总', owner: '车间' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '观察事项', value: `${total} 条` },
              {
                label: '待处理',
                value: `${items.filter((i) => i.status === 'open').length} 条`,
                tone: 'amber',
              },
              {
                label: '已关闭',
                value: `${items.filter((i) => i.status === 'closed').length} 条`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
        <input
          aria-label="关键字"
          placeholder="搜索标题/详情"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select
          aria-label="状态筛选"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ObservationStatus | '')}
        >
          <option value="">全部状态</option>
          <option value="open">待处理</option>
          <option value="in_progress">处理中</option>
          <option value="closed">已关闭</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
        </div>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection
          title="观察清单"
          meta={`共 ${total} 条`}
          lead="按状态分三类：待处理还没人接、处理中在做、已关闭有结论。「流转状态」是把责任往前推，不是把问题消掉。"
        >
      <section className="list">
        {items.length === 0 && !loading ? (
          <p className="empty">暂无现场观察事项</p>
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item.id} data-testid={`observation-${item.id}`}>
                <div className="item-title">{item.title}</div>
                <div className="item-detail">{item.detail}</div>
                <div className="item-meta">
                  <span>门店：{item.shopId}</span>
                  <span>观察人：{item.observer}</span>
                  <span>时间：{item.observedAt}</span>
                  <span className={`status status-${item.status}`}>{statusLabel(item.status)}</span>
                </div>
                <button type="button" onClick={() => void onToggleStatus(item)}>
                  流转状态
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
        </ProtoSection>

        <ProtoSection title="新增观察事项" bleed={false} meta="门店 / 标题 / 详情">

        <form onSubmit={(e) => void onSubmit(e)}>
          <label>
            门店 ID
            <input
              aria-label="门店 ID"
              value={form.shopId}
              onChange={(e) => setForm({ ...form, shopId: e.target.value })}
            />
          </label>
          <label>
            标题
            <input
              aria-label="标题"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label>
            详情
            <textarea
              aria-label="详情"
              value={form.detail}
              onChange={(e) => setForm({ ...form, detail: e.target.value })}
            />
          </label>
          <label>
            观察人
            <input
              aria-label="观察人"
              value={form.observer}
              onChange={(e) => setForm({ ...form, observer: e.target.value })}
            />
          </label>
          <label>
            观察时间
            <input
              aria-label="观察时间"
              type="datetime-local"
              value={form.observedAt}
              onChange={(e) => setForm({ ...form, observedAt: e.target.value })}
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>观察事项不是工单。</strong> 它记的是「看到了什么」，不改生产计划、不改库存。要停产整改，还得走对应的停工单。
          </p>
          <p>
            <strong>关闭要有处置说明。</strong> 「流转状态」只改状态标签，处置结论要写在详情里。只有状态没有说明的关闭，等于把问题藏起来。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ShopObservationPage;
