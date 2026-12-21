import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import { Pager } from '../../../components/Pager.js';
import { statusLabel } from '../../../lib/statusLabel.js';

export interface EngineeringTaskRouteItem {
  id: string;
  taskNo: string;
  customerProject: string;
  productSpec: string;
  processMaterial: string;
  routeName: string;
  /** 老库 khddnr.zt 原值（实测值域 02/04/05/06），无字典，不猜业务含义 */
  status: '02' | '04' | '05' | '06';
  updatedAt: string;
  /** 计划交期（老库 jhsj，19,959/19,959 有值）；「更新时间」老库没有，这一列用它 */
  dueDate?: string;
}

export interface EngineeringTaskRouteListResult {
  items: EngineeringTaskRouteItem[];
  total: number;
}

export interface EngineeringTaskRouteQuery {
  keyword?: string;
  status?: EngineeringTaskRouteItem['status'];
  page?: number;
  pageSize?: number;
}

export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export type EngineeringTaskRouteErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'EMPTY_RESULT';

export class EngineeringTaskRouteError extends Error {
  readonly code: EngineeringTaskRouteErrorCode;

  constructor(code: EngineeringTaskRouteErrorCode, message: string) {
    super(message);
    this.name = 'EngineeringTaskRouteError';
    this.code = code;
  }
}

const STATUS_VALUES: ReadonlyArray<EngineeringTaskRouteItem['status']> = [
  '02',
  '04',
  '05',
  '06',
];

// C1（B110 2026-12-21）：khddnr.zt 字典来自老系统 SQL 逆向（拍板总表），同码同义全站一处
const STATUS_LABELS: Record<EngineeringTaskRouteItem['status'], string> = {
  '02': '作废',
  '04': '已交付',
  '05': '已确认',
  '06': '待发货',
};

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

export function validateQuery(query: EngineeringTaskRouteQuery): EngineeringTaskRouteQuery {
  const normalized: EngineeringTaskRouteQuery = {};

  if (query.keyword !== undefined) {
    if (typeof query.keyword !== 'string') {
      throw new EngineeringTaskRouteError('INVALID_QUERY', 'keyword must be a string');
    }
    const trimmed = query.keyword.trim();
    if (trimmed.length > 100) {
      throw new EngineeringTaskRouteError('INVALID_QUERY', 'keyword length must be <= 100');
    }
    if (trimmed.length > 0) {
      normalized.keyword = trimmed;
    }
  }

  if (query.status !== undefined) {
    if (!STATUS_VALUES.includes(query.status)) {
      throw new EngineeringTaskRouteError('INVALID_QUERY', `invalid status: ${String(query.status)}`);
    }
    normalized.status = query.status;
  }
  const page = query.page === undefined ? 1 : query.page;
  if (!Number.isInteger(page) || page < 1) {
    throw new EngineeringTaskRouteError('INVALID_QUERY', 'page must be a positive integer');
  }
  normalized.page = page;

  const pageSize = query.pageSize === undefined ? DEFAULT_PAGE_SIZE : query.pageSize;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new EngineeringTaskRouteError(
      'INVALID_QUERY',
      `pageSize must be an integer between 1 and ${MAX_PAGE_SIZE}`,
    );
  }
  normalized.pageSize = pageSize;

  return normalized;
}

export function validateListResult(result: unknown): EngineeringTaskRouteListResult {
  if (result === null || typeof result !== 'object') {
    throw new EngineeringTaskRouteError('EMPTY_RESULT', 'invalid response payload');
  }
  const payload = result as Partial<EngineeringTaskRouteListResult>;
  if (!Array.isArray(payload.items)) {
    throw new EngineeringTaskRouteError('EMPTY_RESULT', 'response items must be an array');
  }
  if (typeof payload.total !== 'number' || !Number.isFinite(payload.total)) {
    throw new EngineeringTaskRouteError('EMPTY_RESULT', 'response total must be a number');
  }
  const items: EngineeringTaskRouteItem[] = payload.items.map((raw, index) => {
    if (raw === null || typeof raw !== 'object') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}] is not an object`);
    }
    const item = raw as Partial<EngineeringTaskRouteItem>;
    if (typeof item.id !== 'string' || item.id.length === 0) {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].id is invalid`);
    }
    if (typeof item.taskNo !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].taskNo is invalid`);
    }
    if (typeof item.customerProject !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].customerProject is invalid`);
    }
    if (typeof item.productSpec !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].productSpec is invalid`);
    }
    if (typeof item.processMaterial !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].processMaterial is invalid`);
    }
    if (typeof item.routeName !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].routeName is invalid`);
    }
    if (item.status === undefined || !STATUS_VALUES.includes(item.status)) {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].status is invalid`);
    }
    if (typeof item.updatedAt !== 'string') {
      throw new EngineeringTaskRouteError('EMPTY_RESULT', `item[${index}].updatedAt is invalid`);
    }
    return {
      id: item.id,
      taskNo: item.taskNo,
      customerProject: item.customerProject,
      productSpec: item.productSpec,
      processMaterial: item.processMaterial,
      routeName: item.routeName,
      status: item.status,
      updatedAt: item.updatedAt,
      dueDate: typeof item.dueDate === 'string' ? item.dueDate : '',
    };
  });
  return { items, total: payload.total };
}

export async function fetchEngineeringTaskRoutes(
  client: ApiClientLike,
  query: EngineeringTaskRouteQuery,
): Promise<EngineeringTaskRouteListResult> {
  const normalized = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>('/api/tnet/page/engineeringTaskRoute', {
      keyword: normalized.keyword,
      status: normalized.status,
      page: normalized.page,
      pageSize: normalized.pageSize,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown network failure';
    throw new EngineeringTaskRouteError('NETWORK_ERROR', message);
  }
  return validateListResult(raw);
}

export interface EngineeringTaskRoutePageProps {
  /** 不注入则用真服务客户端（baseUrl='' → 相对 /api，由 vite 代理/Electron 转发） */
  client?: ApiClientLike;
  /** F110 工程族合并：在 EngineeringFollowWorkspace 内嵌时撤旧跨页页签与自写工程链 */
  embedded?: boolean;
}

const defaultClient: ApiClientLike = createHttpEngineeringTaskRouteClient({ baseUrl: '' });

export function EngineeringTaskRoutePage(props: EngineeringTaskRoutePageProps): JSX.Element {
  const client = props.client ?? defaultClient;
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<EngineeringTaskRouteItem['status'] | ''>('');
  const [items, setItems] = useState<EngineeringTaskRouteItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchEngineeringTaskRoutes(client, {
        keyword: keyword.length > 0 ? keyword : undefined,
        status: status === '' ? undefined : status,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      if (err instanceof EngineeringTaskRouteError) {
        setError(`${err.code}: ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : 'unknown error');
      }
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const statusOptions = useMemo(
    () => [
      { value: '', label: '全部状态' },
      ...STATUS_VALUES.map((v) => ({ value: v, label: STATUS_LABELS[v] })),
    ],
    [],
  );

  return (
    <div className="engineering-task-route-page" data-testid="engineering-task-route-page">
      <ProtoPage
        eyebrow="工程任务路线"
        title="客户工程 / 产品规格 / 工艺用料"
        hint={
          <>
            数据口径：现有订单行（<code>客户订单行</code>）真实数据（条数见页内现算）；路线缺 <code>工艺路线</code>（仅 30%）时按产品代码 +
            模号从工艺路线表（<code>生产路线图</code>）重建工序链；状态照现有记录显示（02/04/05/06，暂未配字典，不猜义）；
            「mz」为现有记录数值（疑似单重，暂未配字典）；
            <strong>现有数据没有「更新时间」字段</strong>（lastUpdateDate 0/19,959 有值），所以这一列改看
            <strong>计划交期</strong>（19,959/19,959 有值）——空着不如给一个真有的时间。
          </>
        }
        tabs={props.embedded ? undefined : [
          { label: '客户产品工程档案', path: '/engineering/customer-products' },
          { label: '排模号版本', path: '/engineering/design-versions' },
          { label: '工程任务路线（本步骤）', path: '/engineering/task-route', current: true },
        ]}
        stepLabel={props.embedded ? undefined : { title: '工程链', note: '产品定义 → 图纸参数 → 工艺路线 → 版本草稿 → 发布' }}
        steps={props.embedded ? undefined : [
          { title: '产品定义', owner: '工程', state: 'done' },
          { title: '图纸与参数', owner: '工程', state: 'done' },
          { title: '工艺路线与用料', owner: '工艺', state: 'current' },
          { title: '版本草稿', owner: '工程' },
          { title: '正式发布', owner: '工程 / 审批' },
        ]}
      >
        <ProtoSection title="按任务号 / 客户工程查询" bleed={false} meta="engineeringTaskRoute">
      <section className="engineering-task-route-page__filters">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="任务号 / 客户工程 / 产品规格"
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as EngineeringTaskRouteItem['status'] | '')
            }
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => {
            if (page !== 1) setPage(1);
            else void load();
          }}
          disabled={loading}
        >
          {loading ? '加载中…' : '查询'}
        </button>
      </section>
        </ProtoSection>

      {error.length > 0 ? (
        <div className="engineering-task-route-page__error" role="alert">
          {error}
        </div>
      ) : null}

      <ProtoSection
        title="工程任务清单"
        meta={`共 ${total} 条`}
        lead={<>保存前核对当前工艺路线与当前用料明细；草稿版本记录要能回答「改过之后和上一版差多少」。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>只存草稿不发正式版</strong>
            <p>这一页存的是草稿；正式技术版是整包发布时才产生的。改规格要看四域影响，到订单改单影响预览看。</p>
            <a className="button" href="#/order/change-preview">看改单影响</a>
          </>
        }
      >
      <section className="engineering-task-route-page__table">
        <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>任务号</th>
              <th>客户工程</th>
              <th>产品规格</th>
              <th>mz</th>
              <th>路线</th>
              <th>状态</th>
              <th>计划交期</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={7}>{loading ? '加载中…' : '暂无数据'}</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td>{item.taskNo}</td>
                  <td>{item.customerProject}</td>
                  <td>{item.productSpec}</td>
                  <td>{item.processMaterial}</td>
                  <td>{item.routeName}</td>
                  <td>{STATUS_LABELS[item.status] ?? `状态待核（原值 ${item.status}）`}</td>
                  <td>{item.dueDate || item.updatedAt || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
        <Pager
          page={page}
          pages={Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE))}
          onChange={setPage}
          total={total}
          size={DEFAULT_PAGE_SIZE}
          label="工程任务路线分页"
        />
        <footer className="engineering-task-route-page__footer">共 {total} 条</footer>
      </section>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default EngineeringTaskRoutePage;

// ── 真服务接线（T4，2026-12-02：GET page/engineeringTaskRoute）──────────────
// 页面只依赖 client.get(path, params)；形状做「有 code 按信封、无 code 视为 data」加法兼容。
export interface HttpEngineeringTaskRouteClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpEngineeringTaskRouteClient(
  options: HttpEngineeringTaskRouteClientOptions,
): ApiClientLike {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) {
      if (v !== undefined && v !== null && String(v).length > 0) qs.set(k, String(v));
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}${suffix}`); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data as T;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body as T;
  }

  return { get };
}
