import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface AluminiumPriceRecord {
  id: string;
  /** 交易日期 YYYY-MM-DD */
  tradeDate: string;
  /** 市场/品牌，如 长江有色 / 上海有色 */
  market: string;
  /** 规格，如 A00 */
  spec: string;
  /** 价格（元/吨） */
  price: number;
  /** 涨跌（元/吨） */
  change: number;
  /** 更新时间 ISO */
  updatedAt: string;
}

export interface AluminiumPriceQuery {
  market?: string;
  spec?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface AluminiumPricePage {
  items: AluminiumPriceRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AluminiumPriceApi {
  list(query: AluminiumPriceQuery): Promise<AluminiumPricePage>;
}

export type AluminiumPriceErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class AluminiumPriceError extends Error {
  readonly code: AluminiumPriceErrorCode;
  constructor(code: AluminiumPriceErrorCode, message: string) {
    super(message);
    this.name = 'AluminiumPriceError';
    this.code = code;
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_PAGE_SIZE = 200;

/** 入参校验：非法参数抛 INVALID_QUERY */
export function validateQuery(query: AluminiumPriceQuery): Required<Pick<AluminiumPriceQuery, 'page' | 'pageSize'>> & AluminiumPriceQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new AluminiumPriceError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new AluminiumPriceError('INVALID_QUERY', `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数`);
  }
  if (query.from !== undefined && !DATE_RE.test(query.from)) {
    throw new AluminiumPriceError('INVALID_QUERY', 'from 必须为 YYYY-MM-DD');
  }
  if (query.to !== undefined && !DATE_RE.test(query.to)) {
    throw new AluminiumPriceError('INVALID_QUERY', 'to 必须为 YYYY-MM-DD');
  }
  if (query.from !== undefined && query.to !== undefined && query.from > query.to) {
    throw new AluminiumPriceError('INVALID_QUERY', 'from 不能晚于 to');
  }
  if (query.market !== undefined && query.market.trim() === '') {
    throw new AluminiumPriceError('INVALID_QUERY', 'market 不能为空字符串');
  }
  if (query.spec !== undefined && query.spec.trim() === '') {
    throw new AluminiumPriceError('INVALID_QUERY', 'spec 不能为空字符串');
  }
  return { ...query, page, pageSize };
}

/** 基于 fetch 的真实 HTTP 客户端实现（接真 API，不 mock） */
export function createHttpAluminiumPriceApi(baseUrl: string, fetchImpl: typeof fetch = fetch): AluminiumPriceApi {
  const root = baseUrl.replace(/\/+$/, '');
  return {
    async list(query: AluminiumPriceQuery): Promise<AluminiumPricePage> {
      const q = validateQuery(query);
      const params = new URLSearchParams();
      params.set('page', String(q.page));
      params.set('pageSize', String(q.pageSize));
      if (q.market) params.set('market', q.market);
      if (q.spec) params.set('spec', q.spec);
      if (q.from) params.set('from', q.from);
      if (q.to) params.set('to', q.to);
      let res: Response;
      try {
        res = await fetchImpl(`${root}/api/tnet/page/aluminiumPrice?${params.toString()}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (e) {
        throw new AluminiumPriceError('NETWORK_ERROR', `网络请求失败: ${(e as Error).message}`);
      }
      if (!res.ok) {
        throw new AluminiumPriceError('SERVER_ERROR', `服务端返回 ${res.status}`);
      }
      const body = (await res.json()) as Partial<AluminiumPricePage>;
      if (!body || !Array.isArray(body.items)) {
        throw new AluminiumPriceError('SERVER_ERROR', '响应格式非法');
      }
      return {
        items: body.items as AluminiumPriceRecord[],
        total: typeof body.total === 'number' ? body.total : body.items.length,
        page: typeof body.page === 'number' ? body.page : q.page,
        pageSize: typeof body.pageSize === 'number' ? body.pageSize : q.pageSize,
      };
    },
  };
}

export interface AluminiumPricePageProps {
  api: AluminiumPriceApi;
  initialQuery?: AluminiumPriceQuery;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: AluminiumPriceErrorCode; message: string }
  | { status: 'ready'; data: AluminiumPricePage };

function formatPrice(n: number): string {
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatChange(n: number): string {
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}`;
}

export function AluminiumPricePage({ api, initialQuery }: AluminiumPricePageProps): JSX.Element {
  const [market, setMarket] = useState<string>(initialQuery?.market ?? '');
  const [spec, setSpec] = useState<string>(initialQuery?.spec ?? '');
  const [from, setFrom] = useState<string>(initialQuery?.from ?? '');
  const [to, setTo] = useState<string>(initialQuery?.to ?? '');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const pageSize = initialQuery?.pageSize ?? 20;
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const query = useMemo<AluminiumPriceQuery>(() => {
    const q: AluminiumPriceQuery = { page, pageSize };
    if (market.trim()) q.market = market.trim();
    if (spec.trim()) q.spec = spec.trim();
    if (from) q.from = from;
    if (to) q.to = to;
    return q;
  }, [market, spec, from, to, page, pageSize]);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const validated = validateQuery(query);
      const data = await api.list(validated);
      setState({ status: 'ready', data });
    } catch (e) {
      if (e instanceof AluminiumPriceError) {
        setState({ status: 'error', code: e.code, message: e.message });
      } else {
        setState({ status: 'error', code: 'SERVER_ERROR', message: (e as Error).message });
      }
    }
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = state.status === 'ready' ? Math.max(1, Math.ceil(state.data.total / state.data.pageSize)) : 1;

  return (
    <div className="aluminium-price-page" data-testid="aluminium-price-page">
      <header className="aluminium-price-page__header">
        <h1>铝锭价格</h1>
      </header>
      <form
        className="aluminium-price-page__filters"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          void load();
        }}
      >
        <label>
          市场
          <input
            name="market"
            value={market}
            placeholder="如 长江有色"
            onChange={(e) => setMarket(e.target.value)}
          />
        </label>
        <label>
          规格
          <input
            name="spec"
            value={spec}
            placeholder="如 A00"
            onChange={(e) => setSpec(e.target.value)}
          />
        </label>
        <label>
          起始日期
          <input name="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          结束日期
          <input name="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button type="submit">查询</button>
      </form>

      {state.status === 'loading' && <div data-testid="aluminium-price-loading">加载中…</div>}
      {state.status === 'error' && (
        <div className="aluminium-price-page__error" data-testid="aluminium-price-error" role="alert">
          错误[{state.code}]：{state.message}
        </div>
      )}
      {state.status === 'ready' && (
        <>
          <table className="aluminium-price-page__table" data-testid="aluminium-price-table">
            <thead>
              <tr>
                <th>交易日期</th>
                <th>市场</th>
                <th>规格</th>
                <th>价格(元/吨)</th>
                <th>涨跌</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} data-testid="aluminium-price-empty">
                    暂无数据
                  </td>
                </tr>
              ) : (
                state.data.items.map((row) => (
                  <tr key={row.id} data-testid={`aluminium-price-row-${row.id}`}>
                    <td>{row.tradeDate}</td>
                    <td>{row.market}</td>
                    <td>{row.spec}</td>
                    <td>{formatPrice(row.price)}</td>
                    <td className={row.change > 0 ? 'up' : row.change < 0 ? 'down' : ''}>
                      {formatChange(row.change)}
                    </td>
                    <td>{row.updatedAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <footer className="aluminium-price-page__pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="aluminium-price-pager-info">
              第 {state.data.page} / {totalPages} 页，共 {state.data.total} 条
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </footer>
        </>
      )}
    </div>
  );
}

export default AluminiumPricePage;
