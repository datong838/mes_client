import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.materialConsumption — 物料消耗统计页面
 * 模块 TNET / 域 page
 *
 * 依赖：
 *  - T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）
 *  - T-D1-shell 桌面壳（preload 暴露的 fetch 能力）
 *  - T-F1-workbench-home 工作台首页框架
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface MaterialConsumptionRow {
  materialCode: string;
  /** 老库 clckdnr 只有物料编码，没有名称/单位/金额——缺的字段留空，页面显示「来源缺失」 */
  materialName: string;
  unit: string;
  consumedQty: number;
  /** 后端未给金额汇总时为 null（不是 0） */
  consumedAmount: number | null;
  workOrderCount: number;
  /** 2026-12-04 补：后端真实提供的两个字段 */
  departmentCount?: number;
  lastConsumedAt?: string;
}

export interface MaterialConsumptionSummary {
  /** 后端只给 total（记录数），没有金额/数量汇总 */
  totalQty: number | null;
  totalAmount: number | null;
  materialCount: number;
}

export interface MaterialConsumptionQuery {
  startDate: string;
  endDate: string;
  keyword?: string;
  page: number;
  pageSize: number;
}

export interface MaterialConsumptionResult {
  rows: MaterialConsumptionRow[];
  summary: MaterialConsumptionSummary;
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };

/** 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<ApiResponse<T>>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_DATE_RANGE: 'E_INVALID_DATE_RANGE',
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_KEYWORD: 'E_INVALID_KEYWORD',
  NETWORK_ERROR: 'E_NETWORK_ERROR',
  SERVER_ERROR: 'E_SERVER_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_PAGE_SIZE = 200;
const MAX_KEYWORD_LEN = 64;

export function validateQuery(q: MaterialConsumptionQuery): ApiError | null {
  if (!DATE_RE.test(q.startDate) || !DATE_RE.test(q.endDate)) {
    return { code: ErrorCodes.INVALID_DATE_RANGE, message: '日期格式必须为 YYYY-MM-DD' };
  }
  if (q.startDate > q.endDate) {
    return { code: ErrorCodes.INVALID_DATE_RANGE, message: '开始日期不能晚于结束日期' };
  }
  if (!Number.isInteger(q.page) || q.page < 1) {
    return { code: ErrorCodes.INVALID_PAGE, message: '页码必须为大于等于 1 的整数' };
  }
  if (!Number.isInteger(q.pageSize) || q.pageSize < 1 || q.pageSize > MAX_PAGE_SIZE) {
    return { code: ErrorCodes.INVALID_PAGE_SIZE, message: `每页条数必须为 1~${MAX_PAGE_SIZE} 的整数` };
  }
  if (q.keyword !== undefined && q.keyword.length > MAX_KEYWORD_LEN) {
    return { code: ErrorCodes.INVALID_KEYWORD, message: `关键字长度不能超过 ${MAX_KEYWORD_LEN}` };
  }
  return null;
}

// ---------------------------------------------------------------------------
// service 层：调用真 API
// ---------------------------------------------------------------------------

export const MATERIAL_CONSUMPTION_API = '/api/tnet/page/material-consumption';

/**
 * 2026-12-04 修正：真实接口返回 `{ items, total, page, pageSize, source }`
 * （item = materialCode / consumedQty / ticketCount / departmentCount / lastConsumedAt），
 * 而本页原来只认 `{ rows, summary: {...} }`，于是：
 *   · rows 取不到 → 接口 3,347 条记录，页面表格恒显示「暂无数据」；
 *   · summary 取不到 → 物料数/总消耗量/总金额 三个 KPI 恒为 0。
 * 这里做双形状归一：新形状（items）优先，老形状（rows/summary）保留，测试与 mock 不受影响。
 * 后端没有的字段（名称/单位/金额、数量与金额汇总）一律给 null，页面显示「来源缺失」，不填 0。
 */
function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function normalizeMaterialConsumption(raw: unknown): MaterialConsumptionResult {
  const outer = raw as { ok?: boolean; data?: unknown } | null;
  // 兼容两种客户端：{ ok:true, data } 包装（单测 mock）与裸响应体（liveClient）
  const src = (outer && outer.ok === true && outer.data !== undefined
    ? outer.data
    : raw) as Record<string, unknown> | null;

  const listRaw = Array.isArray(src?.rows)
    ? (src.rows as unknown[])
    : Array.isArray(src?.items)
      ? (src.items as unknown[])
      : [];

  const rows: MaterialConsumptionRow[] = listRaw.map((it) => {
    const r = (it ?? {}) as Record<string, unknown>;
    return {
      materialCode: String(r.materialCode ?? ''),
      materialName: String(r.materialName ?? ''),
      unit: String(r.unit ?? ''),
      consumedQty: num(r.consumedQty) ?? 0,
      consumedAmount: num(r.consumedAmount),
      workOrderCount: num(r.workOrderCount) ?? num(r.ticketCount) ?? 0,
      departmentCount: num(r.departmentCount) ?? undefined,
      lastConsumedAt: r.lastConsumedAt === undefined || r.lastConsumedAt === null
        ? undefined
        : String(r.lastConsumedAt),
    };
  });

  const sum = src?.summary as Record<string, unknown> | undefined;
  const total = num(src?.total) ?? rows.length;
  return {
    rows,
    summary: {
      materialCount: num(sum?.materialCount) ?? total,
      totalQty: num(sum?.totalQty),
      totalAmount: num(sum?.totalAmount),
    },
    total,
    page: num(src?.page) ?? 1,
    pageSize: num(src?.pageSize) ?? 20,
  };
}

export async function fetchMaterialConsumption(
  client: HttpClient,
  query: MaterialConsumptionQuery,
): Promise<ApiResponse<MaterialConsumptionResult>> {
  const invalid = validateQuery(query);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  try {
    const raw = await client.get<unknown>(MATERIAL_CONSUMPTION_API, {
      startDate: query.startDate,
      endDate: query.endDate,
      keyword: query.keyword,
      page: query.page,
      pageSize: query.pageSize,
    });
    return { ok: true, data: normalizeMaterialConsumption(raw) };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, error: { code: ErrorCodes.NETWORK_ERROR, message } };
  }
}

// ---------------------------------------------------------------------------
// 幂等：同一请求（相同 query 序列化）在飞行中不重复发起
// ---------------------------------------------------------------------------

export function serializeQuery(q: MaterialConsumptionQuery): string {
  return JSON.stringify({
    startDate: q.startDate,
    endDate: q.endDate,
    keyword: q.keyword ?? '',
    page: q.page,
    pageSize: q.pageSize,
  });
}

export class InflightGuard {
  private inflight = new Map<string, Promise<ApiResponse<MaterialConsumptionResult>>>();

  run(
    key: string,
    task: () => Promise<ApiResponse<MaterialConsumptionResult>>,
  ): Promise<ApiResponse<MaterialConsumptionResult>> {
    const existing = this.inflight.get(key);
    if (existing) {
      return existing;
    }
    const p = task().finally(() => {
      this.inflight.delete(key);
    });
    this.inflight.set(key, p);
    return p;
  }

  size(): number {
    return this.inflight.size;
  }
}

// ---------------------------------------------------------------------------
// 默认查询
// ---------------------------------------------------------------------------

export function defaultQuery(today: Date = new Date()): MaterialConsumptionQuery {
  const end = formatDate(today);
  const start = formatDate(new Date(today.getTime() - 29 * 24 * 3600 * 1000));
  return { startDate: start, endDate: end, page: 1, pageSize: 20 };
}

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface MaterialConsumptionPageProps {
  client: HttpClient;
}

export function MaterialConsumptionPage(props: MaterialConsumptionPageProps): JSX.Element {
  const { client } = props;
  const [query, setQuery] = useState<MaterialConsumptionQuery>(() => defaultQuery());
  const [result, setResult] = useState<MaterialConsumptionResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const guard = useMemo(() => new InflightGuard(), []);

  const load = useCallback(
    async (q: MaterialConsumptionQuery) => {
      setLoading(true);
      setError(null);
      const key = serializeQuery(q);
      const res = await guard.run(key, () => fetchMaterialConsumption(client, q));
      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
      }
      setLoading(false);
    },
    [client, guard],
  );

  useEffect(() => {
    void load(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void load(query);
    },
    [load, query],
  );

  return (
    <div className="page-material-consumption" data-testid="page-material-consumption">
      <ProtoPage
        eyebrow="WH-08 / 物料消耗统计"
        title="物料消耗统计"
        hint={
          <>
            按物料汇总期间内的实耗量与金额（含工单数）。<strong>消耗以领用出库为准</strong>，不是按 BOM 理论倒算——
            理论值与实际的差，就是这一期间的损耗与超耗。
          </>
        }
        tabs={[
          { label: '物料消耗（本步骤）', path: '/page/material-consumption', current: true },
          { label: '材料入库台账', path: '/stock/receipts' },
          { label: '物料收发统计', path: '/stock/material-flow' },
          { label: '物料收发平衡', path: '/stock/flow-balance' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '物料数', value: `${result?.summary.materialCount ?? 0} 种` },
              {
                label: '总消耗量',
                value: result?.summary.totalQty === null || result?.summary.totalQty === undefined
                  ? '来源缺失'
                  : `${result.summary.totalQty}`,
                tone: 'blue',
              },
              {
                label: '总金额',
                value: result?.summary.totalAmount === null || result?.summary.totalAmount === undefined
                  ? '来源缺失'
                  : `${result.summary.totalAmount}`,
              },
            ]}
          />
        }
      >
        <form className="toolbar" onSubmit={onSubmit}>
        <label>
          开始日期
          <input
            type="date"
            value={query.startDate}
            onChange={(e) => setQuery({ ...query, startDate: e.target.value, page: 1 })}
          />
        </label>
        <label>
          结束日期
          <input
            type="date"
            value={query.endDate}
            onChange={(e) => setQuery({ ...query, endDate: e.target.value, page: 1 })}
          />
        </label>
        <label>
          关键字
          <input
            type="text"
            value={query.keyword ?? ''}
            placeholder="物料编码/名称"
            onChange={(e) => setQuery({ ...query, keyword: e.target.value, page: 1 })}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

        <ProtoSection
          title="按物料汇总的消耗"
          meta={`${result?.rows.length ?? 0} 行`}
          lead="同一个物料被多张工单领用时会汇总成一行。工单数是「被几张单用过」——用得散往往意味着领料没按批，追溯会变难。"
        >
          <div className="table-scroll">
      <table className="data-table" data-testid="data-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>消耗量</th>
            <th>消耗金额</th>
            <th>单据数</th>
            <th>部门数</th>
            <th>最近消耗</th>
          </tr>
        </thead>
        <tbody>
          {result && result.rows.length > 0 ? (
            result.rows.map((r) => (
              <tr key={r.materialCode}>
                <td>{r.materialCode}</td>
                <td>{r.materialName || '来源缺失'}</td>
                <td>{r.consumedQty}</td>
                <td>{r.consumedAmount === null ? '来源缺失' : r.consumedAmount}</td>
                <td>{r.workOrderCount}</td>
                <td>{r.departmentCount ?? '—'}</td>
                <td>{r.lastConsumedAt ?? '—'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={7} className="empty">
                {loading ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
          </div>

      {result ? (
        <footer className="pager" data-testid="pager">
          <button
            type="button"
            disabled={loading || query.page <= 1}
            onClick={() => {
              const next = { ...query, page: query.page - 1 };
              setQuery(next);
              void load(next);
            }}
          >
            上一页
          </button>
          <span>
            第 {result.page} 页 / 共 {Math.max(1, Math.ceil(result.total / result.pageSize))} 页
          </span>
          <button
            type="button"
            disabled={loading || query.page * query.pageSize >= result.total}
            onClick={() => {
              const next = { ...query, page: query.page + 1 };
              setQuery(next);
              void load(next);
            }}
          >
            下一页
          </button>
        </footer>
      ) : null}
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="2 条">
          <p>
            <strong>消耗按实领算，不按 BOM 倒推。</strong> 领了多少就是消耗多少。BOM 是应该用多少，两者的差才是损耗与超耗——倒推会把损耗抹平，永远查不出问题。
          </p>
          <p>
            <strong>金额 = 消耗量 × 该物料最近一次有效采购价</strong>（口径 A，采购明细 <code>cljhcgdnr.cgxj</code>，取制单日期最新的一条）。
            这是「按现价折算」的口径：物料历史价格变动不会回流到已发生的消耗上，跨期比较要看的是「量」。
            没有采购价的物料（如周转箱这类不采购的物资）金额显示<strong>「来源缺失」</strong>，不按 0 计。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default MaterialConsumptionPage;
