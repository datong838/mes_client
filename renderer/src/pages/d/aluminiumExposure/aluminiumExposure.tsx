import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.aluminiumExposure — 铝价基差暴露
 *
 * 2026-12-05 重写（清单第二十节）：
 *  - 原页面按「采购需求 / 已覆盖 / 缺口 / 覆盖率」建模，期望
 *    `{period, items:[{materialCode,demandQty,coveredQty}]}`；后端实际返回的是**每日铝价**
 *    `{items:[{id,tradeDate,spotPrice,futuresPrice,basis,positionTons,platform}], total,
 *     summary:{highCount,mediumCount,lowCount,maxAbsExposure,positionMissing}, note}`。
 *  - 整页按后端能力重写为「基差暴露」：基差 = 期货 − 现货，>30 高、10~30 中、≤10 低。
 *  - 老库没有期货持仓表（futureDetails / futureReport 均 0 行），positionTons 恒 0 ——
 *    页面如实标注「持仓缺失」，不把 0 当成「没有持仓」。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface ExposureQuery {
  page: number;
  pageSize: number;
}

export interface BasisItem {
  id: string;
  symbol: string;
  tradeDate: string;
  spotPrice: number;
  futuresPrice: number;
  basis: number;
  positionTons: number;
  platform: string;
}

export interface ExposureResponse {
  items: BasisItem[];
  total: number;
  page: number;
  pageSize: number;
  note?: string;
  summary?: {
    highCount?: number;
    mediumCount?: number;
    lowCount?: number;
    maxAbsExposure?: number;
    positionMissing?: boolean;
  };
}

export type BasisLevel = 'high' | 'medium' | 'low';

export interface BasisRow extends BasisItem {
  level: BasisLevel;
}

export interface ExposureSummary {
  /** 后端总交易日数 */
  total: number;
  pageRows: number;
  high: number;
  medium: number;
  low: number;
  maxAbsBasis: number;
  positionMissing: boolean;
  rows: BasisRow[];
}

export type ExposureErrorCode = 'INVALID_PAGE' | 'INVALID_PAGE_SIZE' | 'NETWORK_ERROR' | 'BAD_RESPONSE';

export class ExposureError extends Error {
  public readonly code: ExposureErrorCode;
  constructor(code: ExposureErrorCode, message: string) {
    super(message);
    this.name = 'ExposureError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, params?: Record<string, string>): Promise<T>;
}

export function createFetchHttpClient(baseUrl: string): HttpClient {
  return {
    async get<T>(path: string, params?: Record<string, string>): Promise<T> {
      const base = baseUrl === '' ? 'http://127.0.0.1' : baseUrl;
      const url = new URL(path, base);
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          url.searchParams.set(k, v);
        }
      }
      let res: Response;
      try {
        res = await fetch(url.toString(), { method: 'GET', headers: { Accept: 'application/json' } });
      } catch (err) {
        throw new ExposureError('NETWORK_ERROR', `请求失败: ${(err as Error).message}`);
      }
      if (!res.ok) {
        throw new ExposureError('NETWORK_ERROR', `HTTP ${res.status}: ${res.statusText}`);
      }
      try {
        return (await res.json()) as T;
      } catch (err) {
        throw new ExposureError('BAD_RESPONSE', `响应解析失败: ${(err as Error).message}`);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

export const MAX_PAGE_SIZE = 200;

export function validateQuery(query: ExposureQuery): void {
  if (!query || !Number.isInteger(query.page) || query.page < 1) {
    throw new ExposureError('INVALID_PAGE', 'page 必须是大于 0 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > MAX_PAGE_SIZE) {
    throw new ExposureError('INVALID_PAGE_SIZE', `pageSize 必须是 1..${MAX_PAGE_SIZE} 的整数`);
  }
}

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export interface ExposureRepo {
  fetchExposure(query: ExposureQuery): Promise<ExposureResponse>;
}

export function createExposureRepo(http: HttpClient): ExposureRepo {
  return {
    async fetchExposure(query: ExposureQuery): Promise<ExposureResponse> {
      const data = await http.get<ExposureResponse>('/api/tnet/aluminium-exposure', {
        page: String(query.page),
        pageSize: String(query.pageSize),
      });
      if (!data || !Array.isArray(data.items)) {
        throw new ExposureError('BAD_RESPONSE', '响应缺少 items 字段');
      }
      return data;
    },
  };
}

// ---------------------------------------------------------------------------
// service: 聚合
// ---------------------------------------------------------------------------

export const HIGH_BASIS = 30;
export const MEDIUM_BASIS = 10;

export function levelOf(basis: number): BasisLevel {
  if (basis > HIGH_BASIS) return 'high';
  if (basis > MEDIUM_BASIS) return 'medium';
  return 'low';
}

export const LEVEL_LABEL: Record<BasisLevel, string> = {
  high: '高基差',
  medium: '中基差',
  low: '低基差',
};

export function computeSummary(resp: ExposureResponse): ExposureSummary {
  const rows: BasisRow[] = resp.items.map((it) => ({ ...it, level: levelOf(it.basis) }));
  return {
    total: resp.total || rows.length,
    pageRows: rows.length,
    high: rows.filter((r) => r.level === 'high').length,
    medium: rows.filter((r) => r.level === 'medium').length,
    low: rows.filter((r) => r.level === 'low').length,
    maxAbsBasis: rows.length ? Math.max(...rows.map((r) => Math.abs(r.basis))) : 0,
    positionMissing: resp.summary?.positionMissing !== false,
    rows,
  };
}

export interface LoadExposureDeps {
  repo: ExposureRepo;
}

export async function loadExposure(deps: LoadExposureDeps, query: ExposureQuery): Promise<ExposureSummary> {
  validateQuery(query);
  const resp = await deps.repo.fetchExposure(query);
  return computeSummary(resp);
}

// ---------------------------------------------------------------------------
// 页面
// ---------------------------------------------------------------------------

export interface AluminiumExposurePageProps {
  /** 注入的 HTTP 客户端；默认使用真实 fetch 客户端 */
  http?: HttpClient;
  /** 后端 base url */
  baseUrl?: string;
}

function money(v: number): string {
  return v.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

export const AluminiumExposurePage: React.FC<AluminiumExposurePageProps> = ({ http, baseUrl = '' }) => {
  const client = useMemo(() => http ?? createFetchHttpClient(baseUrl), [http, baseUrl]);
  const repo = useMemo(() => createExposureRepo(client), [client]);
  const [query, setQuery] = useState<ExposureQuery>({ page: 1, pageSize: 20 });
  const [summary, setSummary] = useState<ExposureSummary | null>(null);
  const [note, setNote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const run = useCallback(
    async (q: ExposureQuery): Promise<void> => {
      setLoading(true);
      setError('');
      try {
        const resp = await repo.fetchExposure(q);
        setSummary(computeSummary(resp));
        setNote(resp.note ?? '');
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        setSummary(null);
      } finally {
        setLoading(false);
      }
    },
    [repo],
  );

  useEffect(() => {
    void run(query);
  }, [run, query]);

  const totalPages = Math.max(1, Math.ceil((summary?.total ?? 0) / query.pageSize));

  return (
    <div className="page-aluminium-exposure" data-testid="page-aluminium-exposure">
      <ProtoPage
        eyebrow="FN-06 / 铝价基差暴露"
        title="铝价基差暴露"
        hint={
          <>
            每行是一个交易日的铝价：<strong>基差 = 期货价 − 现货价</strong>。
            基差大意味着期货比现货贵得多，是锁价与采购时点的参考——但它<strong>不等于盈亏</strong>，
            真正的盈亏要乘持仓吨数，而现有数据没有持仓数据（见下方口径条）。
          </>
        }
        tabs={[
          { label: '铝价基差（本步骤）', path: '/finance/aluminium-exposure', current: true },
          { label: '价格敞口', path: '/finance/price-risk' },
          { label: '锁价平仓', path: '/finance/hedge-closing' },
          { label: '采购需求分配', path: '/page/purchase-demand-allocation' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '交易日', value: `${summary?.total ?? 0} 天` },
              { label: '本页高基差', value: `${summary?.high ?? 0} 天`, tone: 'amber' },
              {
                label: '持仓数据',
                value: summary?.positionMissing === false ? '有' : '缺失（现有数据没有期货持仓表）',
              },
            ]}
          />
        }
      >
        <ProtoSection
          title="每日基差"
          meta={summary ? `共 ${summary.total} 天` : '加载中'}
          lead="按交易日倒序。现货取当日下旬价、期货取上旬价（现有字段 downPrice/topPrice），基差由二者相减算出；持仓列显示「缺失」是缺数据，不是没持仓。"
        >
          <div className="toolbar">
            <button type="button" onClick={() => void run(query)} disabled={loading} data-testid="btn-query">
              {loading ? '查询中…' : '刷新'}
            </button>
          </div>

          {note !== '' ? (
            <div className="notice" data-testid="api-note">
              <span>{note}</span>
            </div>
          ) : null}

          {error !== '' ? (
            <div className="notice" role="alert" data-testid="error">
              <span>{error}</span>
            </div>
          ) : null}

          <div className="table-scroll">
            <table className="exposure-table data-table" data-testid="exposure-table">
              <thead>
                <tr>
                  <th>交易日</th>
                  <th>现货价（元/吨）</th>
                  <th>期货价（元/吨）</th>
                  <th>基差（元/吨）</th>
                  <th>基差档</th>
                  <th>持仓（吨）</th>
                  <th>报价平台</th>
                </tr>
              </thead>
              <tbody>
                {(summary?.rows ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty" data-testid="empty">
                      {loading ? '加载中…' : '暂无铝价数据'}
                    </td>
                  </tr>
                ) : (
                  (summary?.rows ?? []).map((row) => (
                    <tr key={row.id} data-testid={`row-${row.id}`}>
                      <td>{row.tradeDate || '来源缺失'}</td>
                      <td>{money(row.spotPrice)}</td>
                      <td>{money(row.futuresPrice)}</td>
                      <td>
                        {row.basis > 0 ? '+' : ''}
                        {money(row.basis)}
                      </td>
                      <td>{LEVEL_LABEL[row.level]}</td>
                      <td>{row.positionTons > 0 ? money(row.positionTons) : '缺失'}</td>
                      <td>{row.platform || '来源缺失'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <footer className="pager">
            <span>共 {summary?.total ?? 0} 天</span>
            <button
              type="button"
              disabled={query.page <= 1 || loading}
              onClick={() => setQuery((q) => ({ ...q, page: Math.max(1, q.page - 1) }))}
            >
              上一页
            </button>
            <span>
              第 {query.page} / {totalPages} 页
            </span>
            <button
              type="button"
              disabled={query.page >= totalPages || loading}
              onClick={() => setQuery((q) => ({ ...q, page: Math.min(totalPages, q.page + 1) }))}
            >
              下一页
            </button>
          </footer>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
};

export default AluminiumExposurePage;
