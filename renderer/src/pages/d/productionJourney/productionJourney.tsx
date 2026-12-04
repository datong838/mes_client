import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.productionJourney —— 生产产出汇总（按产品 × 工序）
 *
 * 业务位置：车间主线的横切视图。把完工明细按「排模号 × 工序」汇总，
 * 回答「这个产品在各道工序上一共产出多少、最后一次是什么时候」——
 * 用来对照计划判断哪道工序是瓶颈，也是成本归集与日报的底数。
 *
 * 数据契约（服务端 page-aggregates.page.ts 已核实）：
 *   GET /api/tnet/page/productionJourney?page&pageSize&keyword&status
 *   → items: { id, code(pmno), name("pmno · 工序名"), processCode, plannedQty, completedQty(kg),
 *              outputPcs, updatedAt(最近完工), status, progress }
 *   口径：completedQty = Σ produceFinishDetails.weight（kg）
 *         plannedQty   = Σ khddnr.dhsl（订单订货量，支/件）
 *
 * **为什么不显示完成率**：plannedQty 是订货量（支），completedQty 是完工程重量（kg），
 * 两者单位不同，服务端算出来的 progress 只能靠封顶 100 收场（实测 0102 工序1：计划 306,539 / 完工 70,499kg → 23%，
 * 这个 23% 没有业务含义）。本页因此只给绝对量，不给百分比，避免误导排产。
 *
 * 另：服务端没有「启动执行」handler（POST /api/production/startExecution 返回 501 NOT_IMPLEMENTED），
 * 原页面的「启动执行」按钮已移除，不摆一个必然失败的按钮。
 */

export interface ProductionOutputRow {
  id: string;
  /** 排模号 / 产品编码 */
  code: string;
  /** 展示名：产品 · 工序名 */
  name: string;
  processCode: string;
  /** 累计完工重量(kg) */
  completedKg: number;
  /** 完工支数 */
  outputPcs: number;
  /** 订单订货量合计（支/件，与完工重量不同口径） */
  plannedQty: number;
  /** 最近完工日期 */
  updatedAt: string;
}

export interface ProductionOutputPage {
  items: ProductionOutputRow[];
  total: number;
  page: number;
  pageSize: number;
  note?: string;
}

export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const PRODUCTION_JOURNEY_ENDPOINT = '/api/tnet/page/productionJourney';

export class ProductionJourneyError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ProductionJourneyError';
    this.code = code;
  }
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function text(v: unknown): string {
  return v === undefined || v === null ? '' : String(v);
}

export function parseProductionOutputRow(raw: unknown, index: number): ProductionOutputRow {
  if (typeof raw !== 'object' || raw === null) {
    throw new ProductionJourneyError('E_SCHEMA', `items[${index}] 不是对象`);
  }
  const r = raw as Record<string, unknown>;
  const code = text(r['code']) || text(r['productCode']);
  if (!code) {
    throw new ProductionJourneyError('E_SCHEMA', `items[${index}] 缺少产品编码`);
  }
  return {
    id: text(r['id']) || `${code}:${text(r['processCode'])}`,
    code,
    name: text(r['name']),
    processCode: text(r['processCode']),
    completedKg: num(r['completedQty']),
    outputPcs: num(r['outputPcs']),
    plannedQty: num(r['plannedQty']),
    updatedAt: text(r['updatedAt']),
  };
}

export function parseProductionOutputPage(raw: unknown): ProductionOutputPage {
  const o = (raw ?? {}) as Record<string, unknown>;
  if (!Array.isArray(o['items'])) {
    throw new ProductionJourneyError('E_SCHEMA', '响应缺少 items 数组');
  }
  const items = o['items'].map((it, i) => parseProductionOutputRow(it, i));
  return {
    items,
    total: num(o['total']) || items.length,
    page: num(o['page']) || 1,
    pageSize: num(o['pageSize']) || items.length,
    note: typeof o['note'] === 'string' ? o['note'] : undefined,
  };
}

/** 浏览器 fetch 客户端（相对路径，开发走 vite 代理） */
export function createFetchApiClient(baseUrl = ''): ApiClient {
  return {
    async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(params ?? {})) {
        if (v !== undefined && v !== '') qs.set(k, String(v));
      }
      const url = `${baseUrl}${path}${qs.toString() ? `?${qs.toString()}` : ''}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        throw new ProductionJourneyError('E_HTTP', `HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    },
  };
}

export interface ProductionJourneyProps {
  apiClient?: ApiClient;
  baseUrl?: string;
  initialKeyword?: string;
}

const PAGE_SIZE = 20;

export const ProductionJourney: React.FC<ProductionJourneyProps> = ({
  apiClient,
  baseUrl,
  initialKeyword,
}) => {
  const client = useMemo(
    () => apiClient ?? createFetchApiClient(baseUrl ?? ''),
    [apiClient, baseUrl],
  );

  const [keyword, setKeyword] = useState<string>(initialKeyword ?? '');
  const [appliedKeyword, setAppliedKeyword] = useState<string>(initialKeyword ?? '');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<ProductionOutputPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw = await client.get<unknown>(PRODUCTION_JOURNEY_ENDPOINT, {
        page,
        pageSize: PAGE_SIZE,
        keyword: appliedKeyword.trim() || undefined,
      });
      setData(parseProductionOutputPage(raw));
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载生产产出失败');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client, page, appliedKeyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / (data?.pageSize || PAGE_SIZE)));
  const sumKg = useMemo(() => rows.reduce((s, r) => s + r.completedKg, 0), [rows]);

  return (
    <div className="prod-output-page" data-testid="production-journey">
      <ProtoPage
        eyebrow="PROD-07 / 产出汇总"
        title="生产产出汇总"
        hint={
          <>
            按「产品 × 工序」汇总完工明细：累计完工重量、完工支数、最近完工日期。
            计划量来自订单订货量（支 / 件），与完工重量（kg）<strong>不是同一口径</strong>，因此本页不给完成率——
            服务端那个百分比只能靠封顶 100 收场，会误导排产。
          </>
        }
        tabs={[
          { label: '开工前基线核对', path: '/production/start-check' },
          { label: '现场观察与班次交接', path: '/production/actual-observation' },
          { label: '生产产出汇总（本步骤）', path: '/production/output-summary', current: true },
          { label: '生产日报生成记录', path: '/production/output-history' },
        ]}
        stepLabel={{ title: '生产链', note: '基线 → 备产 → 派工 → 开工登记 → 产出' }}
        steps={[
          { title: '开工基线', owner: '设备 / 模具 / 物料', state: 'done' },
          { title: '备产与排程', owner: '计划', state: 'done' },
          { title: '需求派工', owner: '计划 / 车间', state: 'done' },
          { title: '产出与报工', owner: '车间', state: 'current' },
          { title: '日报与交接', owner: '车间 / 计划' },
        ]}
      >
        <ProtoSection title="按产品 / 物料码查询" bleed={false} meta="完工明细汇总">
        <div className="toolbar">
          <input
            data-testid="pj-keyword"
            type="text"
            placeholder="产品编码 / 物料码"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setAppliedKeyword(keyword);
                setPage(1);
              }
            }}
          />
          <button
            type="button"
            data-testid="pj-search"
            onClick={() => {
              setAppliedKeyword(keyword);
              setPage(1);
            }}
          >
            查询
          </button>
          <button
            type="button"
            data-testid="pj-refresh"
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
        </ProtoSection>

      {error ? (
        <div className="error-banner" role="alert" data-testid="pj-error">
          {error}
        </div>
      ) : null}

      <ProtoSection title="产出汇总" bleed={false}>
      <section className="summary" data-testid="pj-summary">
        <span>产品×工序 {total} 组</span>
        <span>本页累计完工 {sumKg.toLocaleString('en-US')} kg</span>
      </section>
      </ProtoSection>

      <ProtoSection
        title="产品 × 工序产出"
        meta={`共 ${total} 组 · 本页 ${sumKg.toLocaleString('en-US')} kg`}
        lead={<>累计完工重量与支数是报工事实；不给完成率，因为计划量（支/件）和完工量（kg）不同口径。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>看现场原件</strong>
            <p>后面所有更正都以首次开工原件为基准；员工问「为什么少」，要到薪资计算页看来源，不在这里改事实。</p>
            <a className="button" href="#/production/actual-observation">看现场观察</a>
          </>
        }
      >
      <div className="table-scroll">
      <table className="prod-output-table" data-testid="pj-table">
        <thead>
          <tr>
            <th>产品编码</th>
            <th>工序</th>
            <th className="number">累计完工(kg)</th>
            <th className="number">完工支数</th>
            <th className="number">订单计划量</th>
            <th>最近完工</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6} className="production-journey__empty" data-testid="pj-empty">
                {loading ? '加载中…' : '暂无生产产出'}
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id} data-testid={`pj-row-${r.id}`}>
                <td>{r.code}</td>
                <td>{r.processCode || '—'}</td>
                <td className="number">{r.completedKg.toLocaleString('en-US')}</td>
                <td className="number">{r.outputPcs.toLocaleString('en-US')}</td>
                <td className="number">{r.plannedQty > 0 ? r.plannedQty.toLocaleString('en-US') : '—'}</td>
                <td>{String(r.updatedAt).slice(0, 10) || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="pager">
        <button
          type="button"
          data-testid="pj-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="pj-page-info">
          第 {page} / {totalPages} 页，共 {total} 组
        </span>
        <button
          type="button"
          data-testid="pj-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>

      {data?.note ? (
        <p className="page-note" data-testid="pj-note">
          口径：{data.note}
        </p>
      ) : null}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
};

export default ProductionJourney;
