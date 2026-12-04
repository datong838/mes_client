import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * 铝锭价格（老库 cjAlPrice，2,931 行）
 *
 * 业务位置：价格链最上游。采购报价、成本草算、套保平仓、报价价税都要引用这里的日价格。
 *
 * 数据口径（2026-12-03 按服务端定版）：
 *   GET /api/tnet/page/aluminiumPrice?page=&pageSize=
 *     items[i] = { id, date 日期, topPrice 最高价, downPrice 最低价,
 *                  spread 价差(=top-down), platform 报价平台, madeBy 录入人 }
 *   老库这张表只有「一天两价 + 平台 + 录入人」，没有「市场/规格/涨跌/更新时间」，
 *   服务端也只按日期倒序分页、不接收筛选条件；页面原来那四个筛选框是纯摆设，已去掉。
 */

export interface AluminiumPriceRecord {
  id: string;
  /** 交易日期 YYYY-MM-DD */
  date: string;
  /** 最高价（元/吨） */
  topPrice: number;
  /** 最低价（元/吨） */
  downPrice: number;
  /** 价差（元/吨）= 最高 - 最低 */
  spread: number;
  /** 报价平台 */
  platform: string;
  /** 录入人 */
  madeBy: string;
}

export interface AluminiumPriceQuery {
  page: number;
  pageSize: number;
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

export type AluminiumPriceErrorCode = 'INVALID_QUERY' | 'NETWORK_ERROR' | 'SERVER_ERROR';

export class AluminiumPriceError extends Error {
  readonly code: AluminiumPriceErrorCode;
  constructor(code: AluminiumPriceErrorCode, message: string) {
    super(message);
    this.name = 'AluminiumPriceError';
    this.code = code;
  }
}

const MAX_PAGE_SIZE = 200;

/** 入参校验：只认分页（服务端不支持筛选） */
export function validateQuery(query: AluminiumPriceQuery): Required<AluminiumPriceQuery> {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new AluminiumPriceError('INVALID_QUERY', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new AluminiumPriceError('INVALID_QUERY', `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数`);
  }
  return { page, pageSize };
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
  initialQuery?: Partial<AluminiumPriceQuery>;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: AluminiumPriceErrorCode; message: string }
  | { status: 'ready'; data: AluminiumPricePage };

function fmt(n: number): string {
  return Number(n ?? 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function AluminiumPricePage({ api, initialQuery }: AluminiumPricePageProps): JSX.Element {
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const pageSize = initialQuery?.pageSize ?? 20;
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const load = useCallback(async (): Promise<void> => {
    setState({ status: 'loading' });
    try {
      const data = await api.list({ page, pageSize });
      setState({ status: 'ready', data });
    } catch (e) {
      const err = e as AluminiumPriceError;
      setState({ status: 'error', code: err.code ?? 'SERVER_ERROR', message: err.message ?? '加载失败' });
    }
  }, [api, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    const total = state.status === 'ready' ? state.data.total : 0;
    return Math.max(1, Math.ceil(total / pageSize));
  }, [state, pageSize]);

  const rows = state.status === 'ready' ? state.data.items : [];

  return (
    <div className="aluminium-price-page" data-testid="aluminium-price-page">
      <ProtoPage
        eyebrow="FIN-08 / 铝价观察"
        title="铝锭价格"
        hint={
          <>
            老库 <code>cjAlPrice</code> 日行情：每天一条最高价 / 最低价，采购报价、成本草算、套保平仓都以它为基准。
            平台与录入人是老库代码（平台 0/1/2、录入人为工号），库里没有对应字典，按原值显示。
          </>
        }
        tabs={[
          { label: '铝锭价格（本步骤）', path: '/finance/aluminium-price', current: true },
          { label: '铝价与套保平仓', path: '/finance/hedge-closing' },
          { label: '期间资金计划预览', path: '/finance/fund-plan-preview' },
          { label: '会计期间台账', path: '/finance/periods' },
        ]}
        stepLabel={{ title: '经营与关账', note: '铝价观察 → 敞口判断 → 锁价 → 资金计划 → 关账' }}
        steps={[
          { title: '现价观察', owner: '采购 / 经营', state: 'current' },
          { title: '采销对比', owner: '经营' },
          { title: '套保锁价', owner: '经营 / 财务' },
          { title: '资金计划', owner: '财务' },
          { title: '期间关账', owner: '财务' },
        ]}
      >
        <ProtoSection title="行情工具栏" bleed={false} meta="按日行情">
      <section className="toolbar" aria-label="工具栏">
        <button type="button" onClick={() => void load()} disabled={state.status === 'loading'}>
          {state.status === 'loading' ? '加载中…' : '刷新'}
        </button>
        <span className="page-desc" style={{ margin: 0 }}>
          共 {state.status === 'ready' ? state.data.total : 0} 天
        </span>
      </section>
        </ProtoSection>

      {state.status === 'error' ? (
        <div className="error" role="alert" data-testid="aluminium-price-error">
          [{state.code}] {state.message}
        </div>
      ) : null}

      <ProtoSection
        title="铝价日行情"
        meta={`共 ${state.status === 'ready' ? state.data.total : 0} 天`}
        lead={<>采购报价、成本草算、套保平仓都以它为基准；平台与录入人库里没有字典，按原值显示。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>看采销价差与敞口</strong>
            <p>套保不是投机：判断标准是「对冲已有订单」还是「赚价差」。敞口量要能追到具体未锁价订单，否则只是个数。</p>
            <a className="button" href="#/finance/hedge-closing">看套保平仓</a>
          </>
        }
      >
      <div className="table-scroll">
      <table className="grid" data-testid="aluminium-price-table">
        <thead>
          <tr>
            <th>日期</th>
            <th>平台代码</th>
            <th className="number">最高价(元/吨)</th>
            <th className="number">最低价(元/吨)</th>
            <th className="number">价差</th>
            <th>录入人工号</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} data-testid="aluminium-price-empty">
                暂无价格数据
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id} data-testid={`aluminium-price-row-${r.id}`}>
                <td>{r.date}</td>
                <td>{r.platform || '—'}</td>
                <td className="number">{fmt(r.topPrice)}</td>
                <td className="number">{fmt(r.downPrice)}</td>
                <td className="number">{fmt(r.spread)}</td>
                <td>{r.madeBy || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>
      </ProtoSection>

      <footer className="pager">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
      </ProtoPage>
    </div>
  );
}

export default AluminiumPricePage;
