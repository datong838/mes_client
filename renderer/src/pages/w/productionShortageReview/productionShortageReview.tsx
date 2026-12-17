import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * W.page.productionShortageReview —— 生产备料缺口审阅
 *
 * 业务位置：排产落地前最后一道「料够不够」的关口。计划把订单推给车间前，
 * 这页按物料列出「已批未买的物料需求 vs 可用量」，缺口为正的行必须先有人确认（备料/替代/改期），
 * 否则开工就停线。缺口确认记在新台账，不回写老库。
 *
 * 数据契约（服务端 review-shop.page.ts 已核实）：
 *  - GET  /api/tnet/production/shortage-review?page&pageSize
 *        返回 items: materialCode / materialName / spec / grade / requiredAt / workOrderNo /
 *                    requiredQty / availableQty / shortageQty / status(open|acked|closed)
 *        summary: total / openCount / ackedCount / closedCount / totalShortageQty（全量口径，非当前页）
 *        口径：需求 = materialNeedDetails(iState=05 且 hasBuyFlag≠1) 的 auditQuantity 汇总；
 *              可用 = 入库(clrkdnr) − 出库(clckdnr)，与需求物料码同体系
 *  - POST /api/tnet/production/shortage-review/{materialCode}/ack  body: { note? }
 *
 * 说明：服务端不支持按工单/产线过滤（缺口是按物料聚合的），所以页面不做假筛选，只做分页与刷新。
 */

export type ShortageStatus = 'open' | 'acked' | 'closed';

export interface ShortageRow {
  id: string;
  /** 缺货物料码 */
  materialCode: string;
  /** 物料名称（能对上 wlmz 才有，对不上留空，不编） */
  materialName: string;
  /** 规格（老库 wlgg） */
  spec: string;
  /** 牌号（老库 ph） */
  grade: string;
  /** 需求量 */
  requiredQty: number;
  /** 可用量（入库 − 出库） */
  availableQty: number;
  /** 缺口 = max(0, 需求 − 可用) */
  shortageQty: number;
  /** 需求日期（老库 needDate 最早一条） */
  requiredAt: string;
  /** 关联订单（老库 bindWfddbh） */
  boundOrderNo: string;
  /** 该物料累计几条未买需求（老库「已批未买」标记不跟随时会堆到几十条） */
  demandLineCount: number;
  status: ShortageStatus;
}

export interface ShortageSummary {
  total: number;
  openCount: number;
  ackedCount: number;
  closedCount: number;
  totalShortageQty: number;
  /** 不加时间窗时的全量物料数，用于提示「还有多少历史行没看」 */
  allTimeTotal?: number;
  /** 当前窗口起点（YYYY-MM-DD） */
  cutoff?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export const ErrorCodes = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_ID: 'E_INVALID_ID',
  NETWORK: 'E_NETWORK',
  HTTP: 'E_HTTP',
  BAD_PAYLOAD: 'E_BAD_PAYLOAD',
  DUPLICATE_ACK: 'E_DUPLICATE_ACK',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

/** 注入客户端的最小接口：get/post 可能返回信封，也可能直接返回 JSON（两种都兼容） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | undefined>): Promise<unknown>;
  post<T>(path: string, body?: unknown): Promise<unknown>;
}

/** 把「信封 {ok,data}」与「裸 JSON」统一成 ApiResult */
function asResult<T>(raw: unknown): ApiResult<T> {
  if (raw !== null && typeof raw === 'object' && typeof (raw as { ok?: unknown }).ok === 'boolean') {
    return raw as ApiResult<T>;
  }
  return { ok: true, data: raw as T };
}

function buildUrl(path: string, query?: Record<string, string | undefined>): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== '') params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function createHttpClient(baseUrl = ''): HttpClient {
  const doFetch = async (url: string, init?: RequestInit): Promise<unknown> => {
    const res = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    if (!res.ok) {
      throw Object.assign(new Error(`HTTP ${res.status}`), { code: ErrorCodes.HTTP });
    }
    return res.json();
  };
  return {
    get: (path, query) => doFetch(`${baseUrl}${buildUrl(path, query)}`),
    post: (path, body) =>
      doFetch(`${baseUrl}${path}`, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  };
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function text(v: unknown): string {
  return v === undefined || v === null ? '' : String(v);
}

const STATUS_SET: ReadonlySet<string> = new Set(['open', 'acked', 'closed']);

/** 归一化一行；服务端状态是小写 open/acked/closed，大写老数据也兼容 */
export function normalizeRow(raw: unknown): ShortageRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawStatus = String(r['status'] ?? '').toLowerCase();
  const status: ShortageStatus = STATUS_SET.has(rawStatus) ? (rawStatus as ShortageStatus) : 'open';
  const requiredQty = num(r['requiredQty']);
  const availableQty = num(r['availableQty']);
  const shortageQty = r['shortageQty'] === undefined
    ? Math.max(0, requiredQty - availableQty)
    : num(r['shortageQty']);
  return {
    id: text(r['id']) || text(r['materialCode']),
    materialCode: text(r['materialCode']),
    materialName: text(r['materialName']),
    spec: text(r['spec']),
    grade: text(r['grade']),
    requiredQty,
    availableQty,
    shortageQty,
    requiredAt: text(r['requiredAt']),
    boundOrderNo: text(r['workOrderNo']),
    demandLineCount: num(r['demandLineCount']),
    status,
  };
}

export interface ShortagePage {
  items: ShortageRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: ShortageSummary;
  note?: string;
}

export function parsePage(raw: unknown): ShortagePage {
  const o = (raw ?? {}) as Record<string, unknown>;
  if (!Array.isArray(o['items'])) {
    throw Object.assign(new Error('响应缺少 items'), { code: ErrorCodes.BAD_PAYLOAD });
  }
  const items = o['items'].map(normalizeRow);
  const s = (o['summary'] ?? {}) as Record<string, unknown>;
  const summary: ShortageSummary = {
    total: num(s['total']) || items.length,
    openCount: num(s['openCount']),
    ackedCount: num(s['ackedCount']),
    closedCount: num(s['closedCount']),
    totalShortageQty: num(s['totalShortageQty']),
    allTimeTotal: s['allTimeTotal'] === undefined ? undefined : num(s['allTimeTotal']),
    cutoff: typeof s['cutoff'] === 'string' ? s['cutoff'] : undefined,
  };
  return {
    items,
    total: num(o['total']) || items.length,
    page: num(o['page']) || 1,
    pageSize: num(o['pageSize']) || items.length,
    summary,
    note: typeof o['note'] === 'string' ? o['note'] : undefined,
  };
}

const STATUS_LABEL: Record<ShortageStatus, string> = {
  open: '待确认',
  acked: '已确认备料',
  closed: '已满足',
};

const STATUS_COLOR: Record<ShortageStatus, string> = {
  open: '#d93025',
  acked: '#d48806',
  closed: '#188038',
};

export interface ProductionShortageReviewProps {
  client?: HttpClient;
  baseUrl?: string;
}

// 类名刻意避开 "shortage"：它含子串 tag，会被 concepts.css 的 [class*='tag'] 当成徽章
// 套上 inline-flex + 奶油底色（实测过一次，整页布局塌掉）
const PAGE_SIZE = 20;

export function ProductionShortageReview(props: ProductionShortageReviewProps): JSX.Element {
  const client = useMemo(
    () => props.client ?? createHttpClient(props.baseUrl ?? ''),
    [props.client, props.baseUrl],
  );

  const [page, setPage] = useState(1);
  const [includeHistory, setIncludeHistory] = useState(false);
  const [data, setData] = useState<ShortagePage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [ackingId, setAckingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw = await client.get('/api/tnet/production/shortage-review', {
        page: String(page),
        pageSize: String(PAGE_SIZE),
        includeHistory: includeHistory ? '1' : '',
      });
      const res = asResult<unknown>(raw);
      if (!res.ok) {
        setError(res.error);
        setData(null);
        return;
      }
      setData(parsePage(res.data));
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError({ code: err.code ?? ErrorCodes.NETWORK, message: err.message ?? '加载失败' });
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client, page, includeHistory]);

  useEffect(() => {
    void load();
  }, [load]);

  const onAck = useCallback(
    async (row: ShortageRow) => {
      if (row.status !== 'open') {
        setError({ code: ErrorCodes.DUPLICATE_ACK, message: '该缺口已确认，无需重复提交' });
        return;
      }
      setAckingId(row.id);
      setError(null);
      setNotice('');
      try {
        const raw = await client.post(
          `/api/tnet/production/shortage-review/${encodeURIComponent(row.id)}/ack`,
          { note: '' },
        );
        const res = asResult<Record<string, unknown>>(raw);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setNotice(`物料 ${row.materialCode} 缺口已确认${res.data?.['replayed'] ? '（幂等重放，未重复写入）' : ''}`);
        await load();
      } catch (e) {
        const err = e as { code?: string; message?: string };
        setError({ code: err.code ?? ErrorCodes.NETWORK, message: err.message ?? '提交失败' });
      } finally {
        setAckingId(null);
      }
    },
    [client, load],
  );

  const rows = data?.items ?? [];
  const summary = data?.summary ?? {
    total: 0,
    openCount: 0,
    ackedCount: 0,
    closedCount: 0,
    totalShortageQty: 0,
  };
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.pageSize || PAGE_SIZE)));

  return (
    <div className="material-gap-page" data-testid="material-gap-page">
      <ProtoPage
        eyebrow="PROD-04 / 备料缺口"
        title="生产备料缺口"
        hint={
          <>
            已批未买的物料需求与可用量的差额：需求取物料需求明细（<code>iState=05</code> 且未采购），可用 = 入库 − 出库。
            缺口为正的行需要有人确认备料方案后才能开工；确认记录写新台账，不回写现有数据。
          </>
        }
        tabs={[
          { label: '开工前基线核对', path: '/production/start-check' },
          { label: '备产（待开工订单）', path: '/production/task-preparation' },
          { label: '生产需求派工', path: '/production/demand-allocation' },
          { label: '生产备料缺口（本步骤）', path: '/production/shortage-review', current: true },
        ]}
        stepLabel={{ title: '生产链', note: '基线 → 备产 → 派工 → 开工登记 → 产出' }}
        steps={[
          { title: '开工基线', owner: '设备 / 模具 / 物料', state: 'done' },
          { title: '备产与排程', owner: '计划', state: 'done' },
          { title: '需求派工', owner: '计划 / 车间', state: 'done' },
          { title: '备料缺口', owner: '仓库 / 计划', state: 'current' },
          { title: '产出与报工', owner: '车间' },
        ]}
      >
        <ProtoSection title="缺口工具栏" bleed={false} meta="需求 − 可用">
        <div className="toolbar">
          <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh">
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
        </ProtoSection>

      <ProtoSection title="缺口汇总" bleed={false}>
      <section className="summary" data-testid="summary">
        <span>物料 {summary.total}</span>
        <span style={{ color: STATUS_COLOR.open }}>待确认 {summary.openCount}</span>
        <span style={{ color: STATUS_COLOR.acked }}>已确认 {summary.ackedCount}</span>
        <span style={{ color: STATUS_COLOR.closed }}>已满足 {summary.closedCount}</span>
        <span>缺口合计 {summary.totalShortageQty.toLocaleString('en-US')}</span>
        {summary.allTimeTotal !== undefined && summary.allTimeTotal > summary.total ? (
          <span style={{ color: '#7a8aa3' }}>
            另有 {summary.allTimeTotal - summary.total} 个物料只有历史需求（窗口外）
          </span>
        ) : null}
        <label style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <input
            type="checkbox"
            checked={includeHistory}
            onChange={(e) => {
              setIncludeHistory(e.target.checked);
              setPage(1);
            }}
            data-testid="include-history"
          />
          含历史需求
        </label>
      </section>
      </ProtoSection>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}
      {notice ? (
        <div className="notice" data-testid="notice">
          {notice}
        </div>
      ) : null}

      <ProtoSection
        title="备料缺口明细"
        meta={`共 ${data?.total ?? 0} 个物料`}
        lead={<>缺口为正的行要有人确认备料方案后才能开工；确认记录写新台账，<strong>不回写现有数据</strong>。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>确认后备料再开工</strong>
            <p>全厂基线不等于某单可开工。这里是「需求 − 可用」的行级缺口，确认后才进入开工准入的六项联合判定。</p>
            <a className="button" href="#/production/start-check">看开工基线</a>
          </>
        }
      >
      <div className="table-scroll">
      <table className="material-gap-table" data-testid="shortage-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>规格</th>
            <th>牌号（仅型材行有）</th>
            <th className="number">需求量</th>
            <th className="number">可用量</th>
            <th className="number">缺口</th>
            <th>需求日期</th>
            <th>关联订单（需求未绑单）</th>
            <th className="number">需求行数</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={12} data-testid="empty-row">
                {loading ? '加载中…' : '暂无缺口'}
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id} data-testid={`row-${r.id}`}>
                <td>{r.materialCode || '—'}</td>
                <td>{r.materialName || '—'}</td>
                <td>{r.spec || '—'}</td>
                <td>{r.grade || '—'}</td>
                <td className="number">{r.requiredQty}</td>
                <td className="number">{r.availableQty}</td>
                <td className="number" style={{ color: STATUS_COLOR.open }}>
                  {r.shortageQty}
                </td>
                <td>{r.requiredAt || '—'}</td>
                <td>{r.boundOrderNo || '—'}</td>
                <td className="number">{r.demandLineCount || '—'}</td>
                <td style={{ color: STATUS_COLOR[r.status] }}>{STATUS_LABEL[r.status]}</td>
                <td>
                  <button
                    type="button"
                    disabled={r.status !== 'open' || ackingId === r.id}
                    onClick={() => void onAck(r)}
                    data-testid={`ack-${r.id}`}
                  >
                    {ackingId === r.id ? '提交中…' : '确认缺口'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 个物料
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>

      {data?.note ? (
        <p className="page-note" data-testid="note">
          口径：{data.note}
        </p>
      ) : null}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ProductionShortageReview;
