import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-warehouseTaskRoute
 * 页面：收货 / 库存 / 发货 任务路由页（长相同原型对应域）
 * 数据来源：T-D2-api-client 类型化 HTTP 客户端，接真 API（不 mock）。
 */

export type WarehouseTaskDomain = 'receiving' | 'inventory' | 'shipping';

export interface WarehouseTaskRouteItem {
  id: string;
  domain: WarehouseTaskDomain;
  title: string;
  status: 'pending' | 'in_progress' | 'done';
  assignee: string | null;
  updatedAt: string;
}

export interface WarehouseTaskRouteListResponse {
  items: WarehouseTaskRouteItem[];
  total: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const WAREHOUSE_TASK_ROUTE_ENDPOINT = '/api/tnet/page/warehouseTaskRoute';

export const DOMAIN_LABELS: Record<WarehouseTaskDomain, string> = {
  receiving: '收货',
  inventory: '库存',
  shipping: '发货',
};

export const DOMAIN_ORDER: WarehouseTaskDomain[] = ['receiving', 'inventory', 'shipping'];

export const STATUS_LABELS: Record<WarehouseTaskRouteItem['status'], string> = {
  pending: '待处理',
  in_progress: '进行中',
  done: '已完成',
};

const DOMAIN_SET: ReadonlySet<string> = new Set(DOMAIN_ORDER);
const STATUS_SET: ReadonlySet<string> = new Set(['pending', 'in_progress', 'done']);

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  value?: { domain: WarehouseTaskDomain; keyword: string; page: number; pageSize: number };
}

export function validateQuery(input: {
  domain?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}): ValidationResult {
  const errors: string[] = [];
  const domain = input.domain ?? 'receiving';
  if (!DOMAIN_SET.has(domain)) {
    errors.push(`domain 非法: ${String(domain)}`);
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 64) {
    errors.push('keyword 长度不得超过 64');
  }
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    errors.push('page 必须为 >=1 的整数');
  }
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    errors.push('pageSize 必须为 1..100 的整数');
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    errors: [],
    value: { domain: domain as WarehouseTaskDomain, keyword, page, pageSize },
  };
}

export function isWarehouseTaskRouteItem(value: unknown): value is WarehouseTaskRouteItem {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.domain === 'string' &&
    DOMAIN_SET.has(v.domain) &&
    typeof v.title === 'string' &&
    typeof v.status === 'string' &&
    STATUS_SET.has(v.status) &&
    (v.assignee === null || typeof v.assignee === 'string') &&
    typeof v.updatedAt === 'string'
  );
}

/**
 * 真实接口（GET page/warehouseTaskRoute）返回的是入库/出库待办：
 * { id, taskType: 'inbound'|'outbound', documentNo, partyCode, amount, occurredOn, done }
 * 这里把它归一到页面模型；老 mock 形状（含 title/domain/status）优先原样使用。
 */
export function normalizeItem(raw: unknown): WarehouseTaskRouteItem | null {
  if (typeof raw !== 'object' || raw === null) return null;
  if (isWarehouseTaskRouteItem(raw)) return raw;
  const v = raw as Record<string, unknown>;
  const id = typeof v.id === 'string' ? v.id : '';
  const documentNo = typeof v.documentNo === 'string' ? v.documentNo : '';
  const taskType = typeof v.taskType === 'string' ? v.taskType : '';
  if (id === '' || documentNo === '' || taskType === '') return null;
  const inbound = taskType === 'inbound';
  const amount = typeof v.amount === 'number' && Number.isFinite(v.amount) ? v.amount : null;
  const amountText = amount === null ? '' : ` · 金额 ${amount.toLocaleString('zh-CN')}`;
  return {
    id,
    domain: inbound ? 'receiving' : 'shipping',
    title: `${inbound ? '入库' : '出库'} ${documentNo}${amountText}`,
    status: v.done === true ? 'done' : 'pending',
    assignee: typeof v.partyCode === 'string' && v.partyCode !== '' ? v.partyCode : null,
    updatedAt: typeof v.occurredOn === 'string' ? v.occurredOn : '',
  } as WarehouseTaskRouteItem;
}

export function parseListResponse(payload: unknown): WarehouseTaskRouteListResponse {
  if (typeof payload !== 'object' || payload === null) {
    throw new ApiError('E_BAD_RESPONSE', '响应不是对象', 0);
  }
  const p = payload as Record<string, unknown>;
  if (!Array.isArray(p.items)) {
    throw new ApiError('E_BAD_RESPONSE', '响应缺少 items 数组', 0);
  }
  const items: WarehouseTaskRouteItem[] = [];
  for (const raw of p.items) {
    const item = normalizeItem(raw);
    if (item === null) {
      throw new ApiError('E_BAD_RESPONSE', 'items 中存在非法任务项', 0);
    }
    items.push(item);
  }
  const total = typeof p.total === 'number' && Number.isFinite(p.total) ? p.total : items.length;
  return { items, total };
}

export interface WarehouseTaskRouteService {
  list(input: {
    domain: WarehouseTaskDomain;
    keyword: string;
    page: number;
    pageSize: number;
  }): Promise<WarehouseTaskRouteListResponse>;
}

export function createWarehouseTaskRouteService(client: HttpClientLike): WarehouseTaskRouteService {
  return {
    async list(input) {
      const validation = validateQuery(input);
      if (!validation.ok || !validation.value) {
        throw new ApiError('E_INVALID_ARGUMENT', validation.errors.join('; '), 400);
      }
      const v = validation.value;
      const payload = await client.get<unknown>(WAREHOUSE_TASK_ROUTE_ENDPOINT, {
        domain: v.domain,
        keyword: v.keyword.length > 0 ? v.keyword : undefined,
        page: v.page,
        pageSize: v.pageSize,
      });
      return parseListResponse(payload);
    },
  };
}

export interface WarehouseTaskRouteProps {
  client: HttpClientLike;
  initialDomain?: WarehouseTaskDomain;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: WarehouseTaskRouteListResponse };

export function WarehouseTaskRoutePage(props: WarehouseTaskRouteProps): JSX.Element {
  const { client, initialDomain = 'receiving' } = props;
  const service = useMemo(() => createWarehouseTaskRouteService(client), [client]);
  const [domain, setDomain] = useState<WarehouseTaskDomain>(initialDomain);
  const [keyword, setKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [reloadToken, setReloadToken] = useState<number>(0);

  const pageSize = 20;

  useEffect(() => {
    let cancelled = false;
    const validation = validateQuery({ domain, keyword, page, pageSize });
    if (!validation.ok || !validation.value) {
      setState({ kind: 'error', code: 'E_INVALID_ARGUMENT', message: validation.errors.join('; ') });
      return () => {
        cancelled = true;
      };
    }
    setState({ kind: 'loading' });
    service
      .list(validation.value)
      .then((data) => {
        if (!cancelled) setState({ kind: 'ready', data });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          setState({ kind: 'error', code: err.code, message: err.message });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          setState({ kind: 'error', code: 'E_NETWORK', message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [service, domain, keyword, page, reloadToken]);

  const onSelectDomain = useCallback((next: WarehouseTaskDomain) => {
    setDomain(next);
    setPage(1);
  }, []);

  const onKeywordChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setKeyword(event.target.value);
    setPage(1);
  }, []);

  const onReload = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  const totalPages = state.kind === 'ready' ? Math.max(1, Math.ceil(state.data.total / pageSize)) : 1;

  return (
    <div className="warehouse-task-route" data-testid="warehouse-task-route">
      <ProtoPage
        eyebrow="WH-10 / 仓储任务路由"
        title="仓储任务路由"
        hint={
          <>
            按域（收货 / 上架 / 拣货 / 发货）汇总仓储待办任务，看谁在处理、卡在哪一步。
            <strong>任务状态不等于库存状态</strong>——任务做完只说明动作完成了，账要另外看。
          </>
        }
        tabs={[
          { label: '仓储任务路由（本步骤）', path: '/page/warehouse-task-route', current: true },
          { label: '成品库存跟进', path: '/page/warehouse-journey' },
          { label: '在制结存与现货估值', path: '/page/spot-balance' },
          { label: '发货台账', path: '/delivery/shipping' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库', state: 'current' },
          { title: '领用出库', owner: '仓库' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          state.kind === 'ready' ? (
            <ProtoStatus
              items={[
                { label: '任务', value: `${state.data.total} 条` },
                { label: '当前域', value: DOMAIN_LABELS[domain] },
                { label: '本页显示', value: `${state.data.items.length} 行` },
              ]}
            />
          ) : null
        }
      >
        <div className="toolbar">
          {DOMAIN_ORDER.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={domain === d}
              data-testid={`tab-${d}`}
              onClick={() => onSelectDomain(d)}
            >
              {DOMAIN_LABELS[d]}
            </button>
          ))}

          <input
            type="search"
            aria-label="搜索任务"
            placeholder="按标题搜索"
            value={keyword}
            maxLength={64}
            onChange={onKeywordChange}
          />
          <button type="button" onClick={onReload} data-testid="reload">
            刷新
          </button>
        </div>

      {state.kind === 'loading' && (
        <p data-testid="loading">
          加载中…
        </p>
      )}

      {state.kind === 'error' && (
        <div className="notice" role="alert" data-testid="error">
          <span>{state.code} {state.message}</span>
        </div>
      )}

      {state.kind === 'ready' && (
        <>
        <ProtoSection
          title="仓储待办任务"
          meta={`共 ${state.data.total} 条`}
          lead="「域」列标出这一条属于收货还是发货。负责人为空是「没人接」——这类最容易一直挂着，先处理没人接的，再看没完成的。"
        >
          <div className="table-scroll">
          <table className="warehouse-task-route__table">
            <thead>
              <tr>
                <th>任务</th>
                <th>域</th>
                <th>状态</th>
                <th>负责人</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} data-testid="empty">
                    暂无任务
                  </td>
                </tr>
              ) : (
                state.data.items.map((item) => (
                  <tr key={item.id} data-testid={`row-${item.id}`}>
                    <td>{item.title}</td>
                    <td>{DOMAIN_LABELS[item.domain]}</td>
                    <td>{STATUS_LABELS[item.status]}</td>
                    <td>{item.assignee ?? '-'}</td>
                    <td>{item.updatedAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
          <footer className="warehouse-task-route__pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="pager-info">
              {page} / {totalPages}（共 {state.data.total} 条）
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </footer>
        </ProtoSection>
        </>
      )}

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>任务完成不等于账做完。</strong> 「上架完成」是动作做完，库存增加是账上的事。两边不一致时，先查任务与单据有没有绑定。
          </p>
          <p>
            <strong>没人接的任务要优先处理。</strong> 负责人为空说明责任没落地。这类任务放久了，最后会变成「谁都不知道这批货在哪」。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default WarehouseTaskRoutePage;
