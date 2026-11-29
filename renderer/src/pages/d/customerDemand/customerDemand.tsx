import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-customerDemand
 * API: D.page.customerDemand (module TNET, domain page)
 *
 * 客户需求页面：列表 + 新建需求 + 授权草稿。
 * 数据访问通过上游 T-D2-api-client 提供的类型化 HTTP 客户端接真 API（不 mock）。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type DemandStatus = 'draft' | 'pending' | 'authorized' | 'rejected';

export interface CustomerDemand {
  id: string;
  customerId: string;
  customerName: string;
  title: string;
  description: string;
  status: DemandStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDemandInput {
  customerId: string;
  title: string;
  description: string;
}

export interface AuthorizeDraftInput {
  demandId: string;
  operator: string;
}

export interface PageQuery {
  page: number;
  pageSize: number;
  keyword?: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
}

/**
 * 类型化 HTTP 客户端接口（由上游 T-D2-api-client 提供实现）。
 * 页面只依赖该接口，便于测试注入。
 */
export interface DemandApiClient {
  listDemands(query: PageQuery): Promise<PageResult<CustomerDemand>>;
  createDemand(input: CreateDemandInput): Promise<CustomerDemand>;
  authorizeDraft(input: AuthorizeDraftInput): Promise<CustomerDemand>;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const ERROR_CODES = {
  INVALID_CUSTOMER_ID: 'E_INVALID_CUSTOMER_ID',
  INVALID_TITLE: 'E_INVALID_TITLE',
  INVALID_DESCRIPTION: 'E_INVALID_DESCRIPTION',
  INVALID_DEMAND_ID: 'E_INVALID_DEMAND_ID',
  INVALID_OPERATOR: 'E_INVALID_OPERATOR',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
} as const;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: ApiError };

export function validateCreateDemand(input: CreateDemandInput): ValidationResult<CreateDemandInput> {
  const customerId = (input.customerId ?? '').trim();
  const title = (input.title ?? '').trim();
  const description = (input.description ?? '').trim();

  if (customerId.length === 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_CUSTOMER_ID, message: '客户 ID 不能为空' } };
  }
  if (title.length === 0 || title.length > 120) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_TITLE, message: '标题长度需在 1-120 之间' } };
  }
  if (description.length === 0 || description.length > 2000) {
    return {
      ok: false,
      error: { code: ERROR_CODES.INVALID_DESCRIPTION, message: '描述长度需在 1-2000 之间' },
    };
  }
  return { ok: true, value: { customerId, title, description } };
}

export function validateAuthorizeDraft(input: AuthorizeDraftInput): ValidationResult<AuthorizeDraftInput> {
  const demandId = (input.demandId ?? '').trim();
  const operator = (input.operator ?? '').trim();
  if (demandId.length === 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_DEMAND_ID, message: '需求 ID 不能为空' } };
  }
  if (operator.length === 0) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_OPERATOR, message: '操作人不能为空' } };
  }
  return { ok: true, value: { demandId, operator } };
}

// ---------------------------------------------------------------------------
// 幂等键（重复提交保护）
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(input: CreateDemandInput): string {
  return `${input.customerId}::${input.title}::${input.description}`;
}

/**
 * 幂等提交守卫：同一 key 在未完成前不允许再次提交。
 */
export class IdempotencyGuard {
  private readonly inflight = new Set<string>();

  tryAcquire(key: string): boolean {
    if (this.inflight.has(key)) {
      return false;
    }
    this.inflight.add(key);
    return true;
  }

  release(key: string): void {
    this.inflight.delete(key);
  }

  has(key: string): boolean {
    return this.inflight.has(key);
  }
}

// ---------------------------------------------------------------------------
// Service 层（业务编排）
// ---------------------------------------------------------------------------

export class CustomerDemandService {
  private readonly guard = new IdempotencyGuard();

  constructor(private readonly client: DemandApiClient) {}

  async list(query: PageQuery): Promise<PageResult<CustomerDemand>> {
    const page = Number.isFinite(query.page) && query.page > 0 ? Math.floor(query.page) : 1;
    const pageSize =
      Number.isFinite(query.pageSize) && query.pageSize > 0 && query.pageSize <= 200
        ? Math.floor(query.pageSize)
        : 20;
    return this.client.listDemands({ page, pageSize, keyword: query.keyword?.trim() || undefined });
  }

  async create(input: CreateDemandInput): Promise<CustomerDemand> {
    const validated = validateCreateDemand(input);
    if (!validated.ok) {
      throw new Error(`${validated.error.code}: ${validated.error.message}`);
    }
    const key = buildIdempotencyKey(validated.value);
    if (!this.guard.tryAcquire(key)) {
      throw new Error(`${ERROR_CODES.DUPLICATE_SUBMIT}: 请勿重复提交`);
    }
    try {
      return await this.client.createDemand(validated.value);
    } finally {
      this.guard.release(key);
    }
  }

  async authorizeDraft(input: AuthorizeDraftInput): Promise<CustomerDemand> {
    const validated = validateAuthorizeDraft(input);
    if (!validated.ok) {
      throw new Error(`${validated.error.code}: ${validated.error.message}`);
    }
    return this.client.authorizeDraft(validated.value);
  }
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface CustomerDemandPageProps {
  client: DemandApiClient;
  operator?: string;
}

const STATUS_LABEL: Record<DemandStatus, string> = {
  draft: '草稿',
  pending: '待处理',
  authorized: '已授权',
  rejected: '已驳回',
};

export function CustomerDemandPage(props: CustomerDemandPageProps): JSX.Element {
  const { client, operator = 'system' } = props;
  const service = useMemo(() => new CustomerDemandService(client), [client]);

  const [items, setItems] = useState<CustomerDemand[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [keyword, setKeyword] = useState<string>('');

  const [customerId, setCustomerId] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');

  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await service.list({ page: 1, pageSize: 20, keyword });
      setItems(result.items);
      setTotal(result.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, keyword]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleCreate = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      await service.create({ customerId, title, description });
      setCustomerId('');
      setTitle('');
      setDescription('');
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建失败');
    }
  }, [service, customerId, title, description, reload]);

  const handleAuthorize = useCallback(
    async (demandId: string): Promise<void> => {
      setError(null);
      try {
        await service.authorizeDraft({ demandId, operator });
        await reload();
      } catch (e) {
        setError(e instanceof Error ? e.message : '授权失败');
      }
    },
    [service, operator, reload],
  );

  return (
    <div className="customer-demand-page" data-testid="customer-demand-page">
      <header className="customer-demand-page__header">
        <h1>客户需求</h1>
        <span className="customer-demand-page__total" data-testid="total">
          共 {total} 条
        </span>
      </header>

      <section className="customer-demand-page__toolbar">
        <input
          aria-label="搜索关键词"
          placeholder="搜索客户需求"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <button type="button" onClick={() => void reload()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error !== null ? (
        <div className="customer-demand-page__error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}

      <section className="customer-demand-page__form">
        <h2>新建需求</h2>
        <input
          aria-label="客户 ID"
          placeholder="客户 ID"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
        />
        <input
          aria-label="需求标题"
          placeholder="需求标题"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          aria-label="需求描述"
          placeholder="需求描述"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button type="button" onClick={() => void handleCreate()}>
          提交需求
        </button>
      </section>

      <table className="customer-demand-page__table">
        <thead>
          <tr>
            <th>客户</th>
            <th>标题</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={5} data-testid="empty">
                暂无数据
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`row-${item.id}`}>
                <td>{item.customerName}</td>
                <td>{item.title}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.updatedAt}</td>
                <td>
                  {item.status === 'draft' ? (
                    <button type="button" onClick={() => void handleAuthorize(item.id)}>
                      授权草稿
                    </button>
                  ) : null}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default CustomerDemandPage;
