import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-M-mobileMoldHandoff
 * API: M.page.mobileMoldHandoff (module TNET, domain page)
 * 模具交接查看页面（移动端）。
 *
 * 数据来源：T-D2-api-client 类型化 HTTP 客户端接真 API。
 * 上游：T-M1-shell（移动端外壳）、T-F1-workbench-home（工作台首页）、
 *       T-mold.accept（模具验收服务端 handler）。
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type HandoffStatus = 'pending' | 'accepted' | 'rejected';

export interface MoldHandoffItem {
  /** 交接单号 */
  handoffNo: string;
  /** 模具编号 */
  moldNo: string;
  /** 模具名称 */
  moldName: string;
  /** 交接状态 */
  status: HandoffStatus;
  /** 交接人 */
  handoffBy: string;
  /** 接收人 */
  receiveBy: string;
  /** 交接时间 ISO8601 */
  handoffAt: string;
  /** 备注 */
  remark?: string;
}

export interface MoldHandoffListQuery {
  status?: HandoffStatus;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface MoldHandoffListResult {
  items: MoldHandoffItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const HandoffErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_HANDOFF_NO: 'E_INVALID_HANDOFF_NO',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type HandoffErrorCodeType =
  (typeof HandoffErrorCode)[keyof typeof HandoffErrorCode];

export class HandoffError extends Error {
  public readonly code: HandoffErrorCodeType;
  constructor(code: HandoffErrorCodeType, message: string) {
    super(message);
    this.name = 'HandoffError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 输入校验                                                            */
/* ------------------------------------------------------------------ */

const VALID_STATUS: readonly HandoffStatus[] = ['pending', 'accepted', 'rejected'];
const MAX_PAGE_SIZE = 100;
const HANDOFF_NO_RE = /^[A-Za-z0-9_-]{1,64}$/;

export function validateListQuery(query: MoldHandoffListQuery): MoldHandoffListQuery {
  const out: MoldHandoffListQuery = {};
  if (query.status !== undefined) {
    if (!VALID_STATUS.includes(query.status)) {
      throw new HandoffError(
        HandoffErrorCode.INVALID_QUERY,
        `非法状态: ${String(query.status)}`,
      );
    }
    out.status = query.status;
  }
  if (query.keyword !== undefined) {
    const kw = query.keyword.trim();
    if (kw.length > 64) {
      throw new HandoffError(HandoffErrorCode.INVALID_QUERY, '关键字长度不能超过 64');
    }
    if (kw.length > 0) out.keyword = kw;
  }
  const page = query.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new HandoffError(HandoffErrorCode.INVALID_QUERY, 'page 必须为正整数');
  }
  out.page = page;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new HandoffError(
      HandoffErrorCode.INVALID_QUERY,
      `pageSize 必须在 1..${MAX_PAGE_SIZE} 之间`,
    );
  }
  out.pageSize = pageSize;
  return out;
}

export function validateHandoffNo(handoffNo: string): string {
  if (typeof handoffNo !== 'string' || !HANDOFF_NO_RE.test(handoffNo)) {
    throw new HandoffError(HandoffErrorCode.INVALID_HANDOFF_NO, '交接单号非法');
  }
  return handoffNo;
}

/* ------------------------------------------------------------------ */
/* Service 层（业务 + 数据访问编排）                                    */
/* ------------------------------------------------------------------ */

export const HANDOFF_LIST_URL = '/api/tnet/mold/handoff/list';
export const HANDOFF_DETAIL_URL = '/api/tnet/mold/handoff/detail';
export const HANDOFF_ACCEPT_URL = '/api/tnet/mold/handoff/accept';

function wrapError(err: unknown): HandoffError {
  if (err instanceof HandoffError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  return new HandoffError(HandoffErrorCode.NETWORK, msg);
}

export async function fetchHandoffList(
  client: ApiClient,
  query: MoldHandoffListQuery,
): Promise<MoldHandoffListResult> {
  const safe = validateListQuery(query);
  try {
    const res = await client.get<MoldHandoffListResult>(HANDOFF_LIST_URL, {
      status: safe.status,
      keyword: safe.keyword,
      page: safe.page,
      pageSize: safe.pageSize,
    });
    if (!res || !Array.isArray(res.items)) {
      throw new HandoffError(HandoffErrorCode.SERVER, '返回数据格式非法');
    }
    return res;
  } catch (err) {
    throw wrapError(err);
  }
}

export async function fetchHandoffDetail(
  client: ApiClient,
  handoffNo: string,
): Promise<MoldHandoffItem> {
  const no = validateHandoffNo(handoffNo);
  try {
    const res = await client.get<MoldHandoffItem>(HANDOFF_DETAIL_URL, { handoffNo: no });
    if (!res || res.handoffNo !== no) {
      throw new HandoffError(HandoffErrorCode.SERVER, '详情数据非法');
    }
    return res;
  } catch (err) {
    throw wrapError(err);
  }
}

/** 幂等键：同一交接单只允许一次接收动作 */
export function buildAcceptIdempotencyKey(handoffNo: string): string {
  return `mold-handoff-accept:${validateHandoffNo(handoffNo)}`;
}

export async function acceptHandoff(
  client: ApiClient,
  handoffNo: string,
): Promise<MoldHandoffItem> {
  const no = validateHandoffNo(handoffNo);
  try {
    const res = await client.post<MoldHandoffItem>(HANDOFF_ACCEPT_URL, {
      handoffNo: no,
      idempotencyKey: buildAcceptIdempotencyKey(no),
    });
    if (!res || res.handoffNo !== no) {
      throw new HandoffError(HandoffErrorCode.SERVER, '接收结果非法');
    }
    return res;
  } catch (err) {
    throw wrapError(err);
  }
}

/* ------------------------------------------------------------------ */
/* 展示辅助                                                            */
/* ------------------------------------------------------------------ */

export const STATUS_LABEL: Record<HandoffStatus, string> = {
  pending: '待接收',
  accepted: '已接收',
  rejected: '已拒绝',
};

export function formatHandoffTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

/* ------------------------------------------------------------------ */
/* 组件                                                                */
/* ------------------------------------------------------------------ */

export interface MobileMoldHandoffProps {
  client: ApiClient;
  /** 初始状态过滤 */
  initialStatus?: HandoffStatus;
}

export function MobileMoldHandoff(props: MobileMoldHandoffProps): JSX.Element {
  const { client, initialStatus } = props;
  const [status, setStatus] = useState<HandoffStatus | 'all'>(initialStatus ?? 'all');
  const [keyword, setKeyword] = useState<string>('');
  const [items, setItems] = useState<MoldHandoffItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [actingNo, setActingNo] = useState<string>('');

  const query = useMemo<MoldHandoffListQuery>(() => {
    const q: MoldHandoffListQuery = { page: 1, pageSize: 20 };
    if (status !== 'all') q.status = status;
    if (keyword.trim().length > 0) q.keyword = keyword.trim();
    return q;
  }, [status, keyword]);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchHandoffList(client, query);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const e = err instanceof HandoffError ? err : wrapError(err);
      setError(`${e.code}: ${e.message}`);
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const onAccept = useCallback(
    async (handoffNo: string): Promise<void> => {
      setActingNo(handoffNo);
      setError('');
      try {
        const updated = await acceptHandoff(client, handoffNo);
        setItems((prev) =>
          prev.map((it) => (it.handoffNo === updated.handoffNo ? updated : it)),
        );
      } catch (err) {
        const e = err instanceof HandoffError ? err : wrapError(err);
        setError(`${e.code}: ${e.message}`);
      } finally {
        setActingNo('');
      }
    },
    [client],
  );

  return (
    <div className="m-page m-mold-handoff" data-testid="mobile-mold-handoff">
      <header className="m-page__header">
        <h1 className="m-page__title">模具交接</h1>
        <span className="m-page__count" data-testid="handoff-total">
          共 {total} 条
        </span>
      </header>

      <section className="m-page__filters">
        <select
          data-testid="handoff-status-filter"
          value={status}
          onChange={(e) => setStatus(e.target.value as HandoffStatus | 'all')}
        >
          <option value="all">全部</option>
          <option value="pending">待接收</option>
          <option value="accepted">已接收</option>
          <option value="rejected">已拒绝</option>
        </select>
        <input
          data-testid="handoff-keyword"
          type="search"
          placeholder="搜索模具编号/名称"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <button type="button" data-testid="handoff-refresh" onClick={() => void load()}>
          刷新
        </button>
      </section>

      {error ? (
        <div className="m-page__error" role="alert" data-testid="handoff-error">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="m-page__loading" data-testid="handoff-loading">
          加载中…
        </div>
      ) : null}

      {!loading && items.length === 0 && !error ? (
        <div className="m-page__empty" data-testid="handoff-empty">
          暂无交接记录
        </div>
      ) : null}

      <ul className="m-page__list" data-testid="handoff-list">
        {items.map((it) => (
          <li
            key={it.handoffNo}
            className={`m-card m-card--${it.status}`}
            data-testid={`handoff-item-${it.handoffNo}`}
          >
            <div className="m-card__row">
              <span className="m-card__mold">{it.moldNo}</span>
              <span className={`m-card__status m-card__status--${it.status}`}>
                {STATUS_LABEL[it.status]}
              </span>
            </div>
            <div className="m-card__name">{it.moldName}</div>
            <div className="m-card__meta">
              <span>交接人：{it.handoffBy}</span>
              <span>接收人：{it.receiveBy}</span>
            </div>
            <div className="m-card__meta">
              <span>交接时间：{formatHandoffTime(it.handoffAt)}</span>
            </div>
            {it.remark ? <div className="m-card__remark">{it.remark}</div> : null}
            {it.status === 'pending' ? (
              <button
                type="button"
                className="m-card__action"
                data-testid={`handoff-accept-${it.handoffNo}`}
                disabled={actingNo === it.handoffNo}
                onClick={() => void onAccept(it.handoffNo)}
              >
                {actingNo === it.handoffNo ? '处理中…' : '确认接收'}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default MobileMoldHandoff;
