import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * H.page.shopMaterialUse —— 现场用料来源查看
 * 模块 TNET / 域 page
 *
 * 分层（同文件内）：
 *  - repo:   fetchMaterialUseRecords —— 通过类型化 HTTP 客户端访问真实 API
 *  - service: queryMaterialUse —— 入参校验 + 业务编排 + 错误码
 *  - handler: useMaterialUseQuery —— 组件侧编排（loading / error / data）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface MaterialUseQuery {
  /** 站点/门店编码 */
  siteCode: string;
  /** 用料日期 yyyy-MM-dd */
  useDate: string;
  /** 可选：物料编码过滤 */
  materialCode?: string;
}

export interface MaterialUseRecord {
  id: string;
  materialCode: string;
  materialName: string;
  /** 用料数量 */
  quantity: number;
  unit: string;
  /** 来源类型：仓库领用 / 供应商直送 / 调拨 */
  sourceType: string;
  /** 来源单号 */
  sourceNo: string;
  /** 来源仓库/供应商 */
  sourceName: string;
  useDate: string;
  operator: string;
}

export interface MaterialUseResult {
  records: MaterialUseRecord[];
  total: number;
}

export type MaterialUseErrorCode =
  | 'INVALID_SITE_CODE'
  | 'INVALID_USE_DATE'
  | 'INVALID_MATERIAL_CODE'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class MaterialUseError extends Error {
  readonly code: MaterialUseErrorCode;
  constructor(code: MaterialUseErrorCode, message: string) {
    super(message);
    this.name = 'MaterialUseError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string, params?: Record<string, string>): Promise<T>;
}

const API_BASE = '/api/tnet/page/shopMaterialUse';

/** 默认客户端：基于 fetch 的真实 HTTP 调用 */
export const defaultHttpClient: HttpClient = {
  async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(path, globalThis.location?.origin ?? 'http://localhost');
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, v);
      }
    }
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new MaterialUseError('SERVER_ERROR', `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  },
};

// ---------------------------------------------------------------------------
// repo 层
// ---------------------------------------------------------------------------

export async function fetchMaterialUseRecords(
  client: HttpClient,
  query: MaterialUseQuery,
): Promise<MaterialUseResult> {
  const params: Record<string, string> = {
    siteCode: query.siteCode,
    useDate: query.useDate,
  };
  if (query.materialCode) {
    params.materialCode = query.materialCode;
  }
  try {
    return await client.get<MaterialUseResult>(API_BASE, params);
  } catch (err) {
    if (err instanceof MaterialUseError) {
      throw err;
    }
    throw new MaterialUseError(
      'NETWORK_ERROR',
      err instanceof Error ? err.message : 'network error',
    );
  }
}

// ---------------------------------------------------------------------------
// service 层：入参校验 + 业务编排
// ---------------------------------------------------------------------------

const SITE_CODE_RE = /^[A-Za-z0-9_-]{2,32}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MATERIAL_CODE_RE = /^[A-Za-z0-9_-]{1,32}$/;

export function validateQuery(query: MaterialUseQuery): void {
  if (!SITE_CODE_RE.test(query.siteCode)) {
    throw new MaterialUseError('INVALID_SITE_CODE', 'siteCode 非法');
  }
  if (!DATE_RE.test(query.useDate) || Number.isNaN(Date.parse(query.useDate))) {
    throw new MaterialUseError('INVALID_USE_DATE', 'useDate 非法');
  }
  if (query.materialCode !== undefined && query.materialCode !== '') {
    if (!MATERIAL_CODE_RE.test(query.materialCode)) {
      throw new MaterialUseError('INVALID_MATERIAL_CODE', 'materialCode 非法');
    }
  }
}

export async function queryMaterialUse(
  client: HttpClient,
  query: MaterialUseQuery,
): Promise<MaterialUseResult> {
  validateQuery(query);
  const result = await fetchMaterialUseRecords(client, query);
  if (!result || !Array.isArray(result.records)) {
    throw new MaterialUseError('SERVER_ERROR', '响应结构非法');
  }
  return result;
}

// ---------------------------------------------------------------------------
// handler 层：组件侧编排
// ---------------------------------------------------------------------------

export interface UseMaterialUseState {
  loading: boolean;
  error: MaterialUseError | null;
  data: MaterialUseResult | null;
}

export function useMaterialUseQuery(
  client: HttpClient,
  query: MaterialUseQuery | null,
): UseMaterialUseState & { reload: () => void } {
  const [state, setState] = useState<UseMaterialUseState>({
    loading: false,
    error: null,
    data: null,
  });
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!query) {
      setState({ loading: false, error: null, data: null });
      return;
    }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    queryMaterialUse(client, query)
      .then((data) => {
        if (!cancelled) {
          setState({ loading: false, error: null, data });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const e =
            err instanceof MaterialUseError
              ? err
              : new MaterialUseError('SERVER_ERROR', 'unknown error');
          setState({ loading: false, error: e, data: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, query?.siteCode, query?.useDate, query?.materialCode, tick]);

  return { ...state, reload };
}

// ---------------------------------------------------------------------------
// 视图
// ---------------------------------------------------------------------------

export interface ShopMaterialUsePageProps {
  client?: HttpClient;
  /** 默认站点编码 */
  defaultSiteCode?: string;
  /** 默认日期 */
  defaultUseDate?: string;
}

function todayStr(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export const ShopMaterialUsePage: React.FC<ShopMaterialUsePageProps> = ({
  client = defaultHttpClient,
  defaultSiteCode = 'SITE001',
  defaultUseDate = todayStr(),
}) => {
  const [siteCode, setSiteCode] = useState(defaultSiteCode);
  const [useDate, setUseDate] = useState(defaultUseDate);
  const [materialCode, setMaterialCode] = useState('');
  const [submitted, setSubmitted] = useState<MaterialUseQuery | null>({
    siteCode: defaultSiteCode,
    useDate: defaultUseDate,
  });

  const { loading, error, data, reload } = useMaterialUseQuery(client, submitted);

  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitted({
        siteCode: siteCode.trim(),
        useDate: useDate.trim(),
        materialCode: materialCode.trim() || undefined,
      });
    },
    [siteCode, useDate, materialCode],
  );

  const rows = useMemo(() => data?.records ?? [], [data]);

  return (
    <div className="page-shop-material-use" data-testid="shop-material-use-page">
      <header className="page-header">
        <h1>现场用料来源查看</h1>
      </header>

      <form className="filter-bar" onSubmit={onSubmit} data-testid="filter-form">
        <label>
          站点编码
          <input
            name="siteCode"
            value={siteCode}
            onChange={(e) => setSiteCode(e.target.value)}
            placeholder="SITE001"
          />
        </label>
        <label>
          用料日期
          <input
            name="useDate"
            type="date"
            value={useDate}
            onChange={(e) => setUseDate(e.target.value)}
          />
        </label>
        <label>
          物料编码
          <input
            name="materialCode"
            value={materialCode}
            onChange={(e) => setMaterialCode(e.target.value)}
            placeholder="可选"
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        <button type="button" onClick={reload} disabled={loading}>
          刷新
        </button>
      </form>

      {error && (
        <div className="error-banner" role="alert" data-testid="error-banner">
          错误[{error.code}]：{error.message}
        </div>
      )}

      <table className="material-use-table" data-testid="material-use-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>数量</th>
            <th>单位</th>
            <th>来源类型</th>
            <th>来源单号</th>
            <th>来源</th>
            <th>用料日期</th>
            <th>操作人</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={9} className="empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id} data-testid={`row-${r.id}`}>
                <td>{r.materialCode}</td>
                <td>{r.materialName}</td>
                <td>{r.quantity}</td>
                <td>{r.unit}</td>
                <td>{r.sourceType}</td>
                <td>{r.sourceNo}</td>
                <td>{r.sourceName}</td>
                <td>{r.useDate}</td>
                <td>{r.operator}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="summary" data-testid="summary">
        共 {data?.total ?? 0} 条
      </footer>
    </div>
  );
};

export default ShopMaterialUsePage;

/* ---------------------------------------------------------------------------
 * 真数据版：现场用料按「物料级汇总」展示
 *
 * 口径说明（2026-12-03 对齐）：服务端 page/shopMaterialUse 返回
 *   { items: [{ id, materialCode, usedKg, ticketCount, lastUsedAt }], total, page, pageSize }
 * 数据源是 clckdnr（材料出库明细）按 cldm 汇总——老库没有「站点 + 日期」的用料维度，
 * 原页面的 siteCode/useDate 是设计假设，因此这里按真实口径出列，不填假维度。
 * ------------------------------------------------------------------------- */
interface LiveRow {
  id: string;
  materialCode: string;
  usedKg: number;
  ticketCount: number;
  lastUsedAt: string;
}

export const ShopMaterialUseLivePage: React.FC = () => {
  const [rows, setRows] = React.useState<LiveRow[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const pageSize = 20;

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    fetch(`/api/tnet/page/shopMaterialUse?page=${page}&pageSize=${pageSize}`, {
      headers: { Accept: 'application/json' },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((body: { items?: LiveRow[]; total?: number }) => {
        if (!alive) return;
        setRows(Array.isArray(body.items) ? body.items : []);
        setTotal(typeof body.total === 'number' ? body.total : 0);
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [page]);

  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <ProtoPage
        eyebrow="WH-02 / 现场用料与批次追溯"
        title="现场用料"
        hint={
          <>
            材料出库明细（clckdnr）按物料汇总：领用重量与出库次数共 {total} 个物料。
            用料看的是「实际领走多少」——一支料一个批次，批次决定追溯。
          </>
        }
        tabs={[
          { label: '现场用料（本步骤）', path: '/more/shop-material-use', current: true },
          { label: '现场领料', path: '/more/shop-material-pick' },
          { label: '物料收发统计', path: '/stock/material-flow' },
          { label: '收发平衡', path: '/stock/flow-balance' },
        ]}
        stepLabel={{ title: '库存链', note: '收 → 存 → 领 → 用料 → 退；用料记实际领走' }}
        steps={[
          { title: '收货暂收', owner: '收货岗', state: 'done' },
          { title: '库存分状态', owner: '仓库', state: 'done' },
          { title: '领料出库', owner: '车间 / 仓库', state: 'done' },
          { title: '现场用料', owner: '车间', state: 'current' },
          { title: '余料退库', owner: '车间 → 质量 / 仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '物料数', value: `${total} 个` },
              { label: '本页', value: `${rows.length} 个` },
              {
                label: '数据口径',
                value: 'clckdnr 按物料汇总',
                tone: 'plain',
              },
            ]}
          />
        }
      >
        {error ? (
          <div className="notice" role="alert">
            <span>{error}</span>
          </div>
        ) : null}

        <ProtoSection
          title="用料汇总"
          meta={`共 ${total} 个物料`}
          lead="按物料编码汇总领用重量（kg）与出库次数。同一物料的实物、可用、占用、待检是四个量——这里记的是「实际领走」，看库存能不能再领要看「可用」，不是总数。"
        >
          <div className="table-scroll">
          <table>
        <thead>
          <tr>
            <th>物料编码</th>
            <th>领用重量(kg)</th>
            <th>出库次数</th>
            <th>最近出库</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id}>
                <td>{r.materialCode}</td>
                <td>{r.usedKg ? r.usedKg.toFixed(2) : '—'}</td>
                <td>{r.ticketCount}</td>
                <td>{r.lastUsedAt || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
          </table>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="3 条">
          <p>
            <strong>一支料一个批次。</strong> 批次决定追溯——用料记录要能回到哪一炉、哪一车，出了问题才查得清。本页先按物料汇总看总量，明细沿用出库单的批次。
          </p>
          <p>
            <strong>实物 ≠ 可用。</strong> 实物 100 吨可能 30 吨被预约、10 吨待检，真正能动的是 60 吨。仓库说有货、计划说没料经常同时成立——说的是不同的量。
          </p>
          <p>
            <strong>不填假维度。</strong> 老库没有「站点 + 日期」的用料维度，这里不摆出来；数据来自 clckdnr 按物料汇总，来源写清楚，不编一个看起来像真的筛选框。
          </p>
        </ProtoSection>

        <div className="pager" role="group" aria-label="现场用料分页">
        <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          上一页
        </button>
        <span className="pager-page">第 {page} / {pages} 页</span>
        <button type="button" className="pager-step" disabled={page >= pages} onClick={() => setPage(page + 1)}>
          下一页
        </button>
        <span className="pager-meta">共 {total} 个物料 · 每页 {pageSize} 个</span>
      </div>
      </ProtoPage>
    </div>
  );
};
