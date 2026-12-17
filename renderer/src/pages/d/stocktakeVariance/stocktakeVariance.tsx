import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

export type StocktakeVarianceStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface StocktakeVarianceRow {
  id: string;
  stocktakeNo: string;
  skuCode: string;
  skuName: string;
  warehouseCode: string;
  bookQty: number;
  countedQty: number;
  varianceQty: number;
  status: StocktakeVarianceStatus;
  countedAt: string;
}

export interface StocktakeVarianceQuery {
  keyword?: string;
  status?: StocktakeVarianceStatus | 'ALL';
  page: number;
  pageSize: number;
}

export interface StocktakeVariancePage {
  rows: StocktakeVarianceRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StocktakeVarianceApi {
  list(query: StocktakeVarianceQuery): Promise<StocktakeVariancePage>;
}

export type StocktakeVarianceErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface StocktakeVarianceError {
  code: StocktakeVarianceErrorCode;
  message: string;
}

export const STOCKTAKE_VARIANCE_ENDPOINT = '/api/tnet/stocktake-variance';

export function createHttpStocktakeVarianceApi(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
): StocktakeVarianceApi {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return {
    async list(query: StocktakeVarianceQuery): Promise<StocktakeVariancePage> {
      const params = new URLSearchParams();
      if (query.keyword) {
        params.set('keyword', query.keyword);
      }
      if (query.status && query.status !== 'ALL') {
        params.set('status', query.status);
      }
      params.set('page', String(query.page));
      params.set('pageSize', String(query.pageSize));
      const url = `${normalizedBase}${STOCKTAKE_VARIANCE_ENDPOINT}?${params.toString()}`;
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`stocktake variance request failed: ${response.status}`);
      }
      // 服务端返回 { items, total }；老写法只认 rows，接口一改就静默成空表
      const payload = (await response.json()) as Partial<StocktakeVariancePage> & { items?: StocktakeVarianceRow[] };
      const list = Array.isArray(payload.rows) ? payload.rows : Array.isArray(payload.items) ? payload.items : [];
      return {
        rows: list,
        total: typeof payload.total === 'number' ? payload.total : 0,
        page: typeof payload.page === 'number' ? payload.page : query.page,
        pageSize: typeof payload.pageSize === 'number' ? payload.pageSize : query.pageSize,
      };
    },
  };
}

export function validateQuery(query: StocktakeVarianceQuery): StocktakeVarianceError | null {
  if (!Number.isInteger(query.page) || query.page < 1) {
    return { code: 'INVALID_QUERY', message: 'page 必须为大于等于 1 的整数' };
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    return { code: 'INVALID_QUERY', message: 'pageSize 必须为 1-200 的整数' };
  }
  if (query.keyword !== undefined && query.keyword.length > 64) {
    return { code: 'INVALID_QUERY', message: 'keyword 长度不能超过 64' };
  }
  return null;
}

export function formatVarianceQty(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value}`;
}

export function varianceTone(value: number): 'positive' | 'negative' | 'zero' {
  if (value > 0) {
    return 'positive';
  }
  if (value < 0) {
    return 'negative';
  }
  return 'zero';
}

export interface StocktakeVariancePageProps {
  api: StocktakeVarianceApi;
  initialKeyword?: string;
  initialStatus?: StocktakeVarianceStatus | 'ALL';
  pageSize?: number;
}

/** 路由注入的 api 缺少 list 时的回退实现（模块级常量：引用稳定，避免 load 依赖变化引发死循环） */
const FALLBACK_API: StocktakeVarianceApi = createHttpStocktakeVarianceApi('');

export function StocktakeVariancePage(props: StocktakeVariancePageProps): JSX.Element {
  const api: StocktakeVarianceApi =
    typeof (props.api as { list?: unknown } | undefined)?.list === 'function'
      ? (props.api as StocktakeVarianceApi)
      : FALLBACK_API;
  const { initialKeyword = '', initialStatus = 'ALL', pageSize = 20 } = props;
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [status, setStatus] = useState<StocktakeVarianceStatus | 'ALL'>(initialStatus);
  const [page, setPage] = useState<number>(1);
  const [rows, setRows] = useState<StocktakeVarianceRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<StocktakeVarianceError | null>(null);

  const load = useCallback(async (): Promise<void> => {
    const query: StocktakeVarianceQuery = {
      keyword: keyword.trim() === '' ? undefined : keyword.trim(),
      status,
      page,
      pageSize,
    };
    const invalid = validateQuery(query);
    if (invalid) {
      setError(invalid);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await api.list(query);
      setRows(result.rows);
      setTotal(result.total);
    } catch (err) {
      setError({
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : '加载盘点差异失败',
      });
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (total <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(total / pageSize));
  }, [total, pageSize]);

  const onSearch = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <div className="stocktake-variance-page" data-testid="stocktake-variance-page">
      <ProtoPage
        eyebrow="WH-05 / 盘点差异与后续责任"
        title="盘点差异"
        hint={<>账上与实物对不上的部分，按盘点单与 SKU 列出。差异的正负与状态都照现有数据原值显示，不替业务判断。</>}
        tabs={[
          { label: '材料入库台账', path: '/stock/receipts' },
          { label: '物料收发统计', path: '/stock/material-flow' },
          { label: '物料收发平衡', path: '/stock/flow-balance' },
          { label: '盘点差异（本步骤）', path: '/more/stocktake-variance', current: true },
        ]}
        stepLabel={{ title: '库存链', note: '暂收 → 检验 → 入库上架 → 领用出库 → 盘点' }}
        steps={[
          { title: '收货暂收', owner: '仓库 / 收货', state: 'done' },
          { title: '检验待检', owner: '质量', state: 'done' },
          { title: '入库上架', owner: '仓库', state: 'done' },
          { title: '领用出库', owner: '车间 / 仓储', state: 'done' },
          { title: '盘点差异', owner: '仓储 / 财务', state: 'current' },
        ]}
      >
        <ProtoSection title="按盘点单 / SKU 查询" bleed={false} meta="盘点差异台账">
        <form className="stocktake-variance-page__filters" onSubmit={onSearch}>
          <input
            aria-label="关键字"
            placeholder="盘点单号 / SKU"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select
            aria-label="状态"
            value={status}
            onChange={(e) => setStatus(e.target.value as StocktakeVarianceStatus | 'ALL')}
          >
            <option value="ALL">全部</option>
            <option value="PENDING">待处理</option>
            <option value="APPROVED">已通过</option>
            <option value="REJECTED">已驳回</option>
          </select>
          <button type="submit" disabled={loading}>
            {loading ? '查询中…' : '查询'}
          </button>
        </form>
        </ProtoSection>

      {error ? (
        <div className="stocktake-variance-page__error" role="alert" data-testid="stocktake-variance-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <ProtoSection
        title="差异明细"
        meta={<>共 {total} 条</>}
        lead={<>差异 = 实盘 − 账面；正负与状态都照现有数据原值显示，不替业务判「盘盈 / 盘亏」。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>把差异落回批次与责任</strong>
            <p>退料不是把料搬回去，是把成本搬回去：查差异要能回到原领料单，否则成本永远对不上。</p>
            <a className="button" href="#/more/shop-material-pick">看现场领料</a>
          </>
        }
      >
      <div className="table-scroll">
      <table className="stocktake-variance-page__table">
        <thead>
          <tr>
            <th>盘点单号</th>
            <th>SKU</th>
            <th>仓库</th>
            <th>账面数量</th>
            <th>实盘数量</th>
            <th>差异</th>
            <th>状态</th>
            <th>盘点时间</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} data-testid="stocktake-variance-empty">
                暂无盘点差异数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} data-testid={`stocktake-variance-row-${row.id}`}>
                <td>{row.stocktakeNo}</td>
                <td>
                  {row.skuCode} {row.skuName}
                </td>
                <td>{row.warehouseCode}</td>
                <td>{row.bookQty}</td>
                <td>{row.countedQty}</td>
                <td className={`variance variance--${varianceTone(row.varianceQty)}`}>
                  {formatVarianceQty(row.varianceQty)}
                </td>
                <td>{statusLabel(row.status)}</td>
                <td>{row.countedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="stocktake-variance-page__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="stocktake-variance-pager">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default StocktakeVariancePage;
