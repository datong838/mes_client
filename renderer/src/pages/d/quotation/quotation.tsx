import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 报价单台账（quotation）
 *
 * 2026-12-04 修正四处错位。原实现把 `sailprice` 的每一行当成一张"报价单"返回，
 * 于是 **74 行明细被报成 74 张单**（真实只有 13 张），而且行内字段全错：
 *   · `name` 填的是 `mz`（膜厚 0.1535）—— 那不是名称；
 *   · `qty` 填的是 `bjcz`（表面材质 6063）—— **把材质当成了数量**；
 *   · `unitPrice` 填的是 `materialPrice`（74 行全 0）；
 *   · `status` 靠 auditDate 有没有值推 AUDITED/DRAFT，没用 `zt` 原值（01 草稿 / 03 已审核）。
 *
 * 真实结构：`sailprice` 一行 = 一条报价明细，单头字段（客户/报价时间/状态/审核）在行上重复。
 * 所以这页分两段：报价单列表（13 张，按单号聚合）+ 单张明细。
 *
 * 明细里有两条别处看不到的信息，这也是这页的价值：
 *   · `gyDetails` 工艺路线（铝挤→时效→精切→冲压→抛光→校直→检验→包装→入库），27/74 有值；
 *   · `bz` 议价备注（"2026年2月的订单开始上涨10%" / "普兴顺嫌贵，低于9元不做"），51/74 有值。
 *
 * 不做的事：税额换算（老库无税率表，只有含税/不含税两态混标）、行金额跨单加总
 * （不同物料单价计量单位不一致）。这两条在 `tax-comparison` 页有更细的核对。
 */

export interface QuotationOrder {
  id: string;
  orderNo: string;
  customerCode: string;
  customerName: string;
  quotedOn: string;
  statusRaw: string;
  statusLabel: string;
  maker: string;
  auditor: string;
  auditedOn: string;
  priceFrom: string;
  lineCount: number;
  productCount: number;
  feeTotal: number;
  lineWithRoute: number;
  lineWithRemark: number;
}

export interface QuotationLine {
  lineNo: string;
  materialCode: string;
  moldNo: string;
  surface: string;
  color: string;
  length: number;
  film: number;
  unit: string;
  fee: number;
  taxFlag: string;
  route: string;
  remark: string;
  priceFrom: string;
  priceTo: string;
}

export interface QuotationSummary {
  orders: number;
  lines: number;
  customers: number;
  feeTotal: number;
  auditedLines: number;
  linesWithRoute: number;
  linesWithRemark: number;
  dateRange: string;
}

export interface QuotationListResponse {
  items: QuotationOrder[];
  total: number;
  page: number;
  pageSize: number;
  summary: QuotationSummary;
  customers: Array<{ code: string; name: string }>;
  filters?: { keyword?: string | null; customerCode?: string | null };
  note?: string;
}

export interface QuotationDetailResponse {
  orderNo: string;
  customerCode: string;
  quotedOn: string;
  statusRaw: string;
  maker: string;
  auditor: string;
  auditedOn: string;
  feeTotal: number;
  items: QuotationLine[];
  total: number;
  note?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const ENDPOINT = '/api/tnet/quotation';
export const LINES_ENDPOINT = '/api/tnet/quotation/lines';

export const ErrorCodes = {
  NETWORK: 'E_NETWORK',
} as const;

/** 状态码值（老库无字典，按 zt 实测两态标注）。 */
export const STATUS_LABEL: Record<string, string> = { '01': '草稿', '03': '已审核' };

export function statusLabel(raw: string): string {
  return STATUS_LABEL[raw] ?? `码值 ${raw}`;
}

/** 工艺路线拆成步骤列表，便于折行显示。 */
export function routeSteps(route: string): string[] {
  if (!route) return [];
  return route
    .split('->')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 加工价合计：只做单内求和，跨单不可比（计量单位不一致）。 */
export function sumFee(lines: QuotationLine[]): number {
  return Math.round(lines.reduce((s, l) => s + l.fee, 0) * 100) / 100;
}

export function createDefaultHttp(baseUrl = ''): HttpClient {
  const join = (path: string, query?: Record<string, string | number>): string => {
    const entries = query ? Object.entries(query).filter(([, v]) => v !== undefined && v !== '') : [];
    const qs = entries.length
      ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`
      : '';
    return `${baseUrl.replace(/\/$/, '')}${path}${qs}`;
  };
  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(join(path, query), { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

function normalizeError(err: unknown): ApiErrorShape {
  if (err && typeof err === 'object') {
    const m = err as { code?: unknown; message?: unknown };
    if (typeof m.code === 'string' && typeof m.message === 'string') {
      return { code: m.code, message: m.message };
    }
    if (typeof m.message === 'string') return { code: ErrorCodes.NETWORK, message: m.message };
  }
  return { code: ErrorCodes.NETWORK, message: '网络请求失败，请稍后重试' };
}

const PAGE_SIZE = 20;

export interface QuotationPageProps {
  http?: HttpClient;
}

export function QuotationPage(props: QuotationPageProps): React.ReactElement {
  const http = useMemo<HttpClient>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [orders, setOrders] = useState<QuotationOrder[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<QuotationSummary | null>(null);
  const [customers, setCustomers] = useState<Array<{ code: string; name: string }>>([]);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [customerCode, setCustomerCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const [detail, setDetail] = useState<QuotationDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [selectedNo, setSelectedNo] = useState<string>('');

  const load = useCallback(
    async (targetPage: number, kw: string, cust: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<QuotationListResponse>(ENDPOINT, {
          page: targetPage,
          pageSize: PAGE_SIZE,
          ...(kw ? { keyword: kw } : {}),
          ...(cust ? { customerCode: cust } : {}),
        });
        setOrders(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
        setCustomers(res.customers ?? []);
        setNote(res.note ?? '');
      } catch (err) {
        setError(normalizeError(err));
        setOrders([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [http],
  );

  useEffect(() => {
    void load(page, applied, customerCode);
  }, [load, page, applied, customerCode]);

  const openDetail = useCallback(
    async (orderNo: string): Promise<void> => {
      setSelectedNo(orderNo);
      setDetailLoading(true);
      try {
        const res = await http.get<QuotationDetailResponse>(LINES_ENDPOINT, { orderNo });
        setDetail(res);
      } catch (err) {
        setError(normalizeError(err));
        setDetail(null);
      } finally {
        setDetailLoading(false);
      }
    },
    [http],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div data-testid="quotation-page">
      <ProtoPage
        eyebrow="QO-01 / 报价单与明细"
        title="报价单台账"
        hint={
          <>
            {summary?.orders ?? 0} 张报价单、{summary?.lines ?? 0} 条明细，覆盖 {summary?.customers ?? 0} 个客户
            （{summary?.dateRange || '—'}）。明细里有<strong>工艺路线</strong>和<strong>议价备注</strong>，
            这两项在别的页面看不到。
          </>
        }
        tabs={[
          { label: '报价单台账（本步骤）', path: '/quotation/ledger', current: true },
          { label: '价税口径核对', path: '/quotation/tax-comparison' },
          { label: '客户工程档案', path: '/engineering/customer-products' },
          { label: '订单交付结果', path: '/order/outcome' },
        ]}
        stepLabel={{ title: '报价链', note: '询价 → 报价行 → 审核 → 订单 → 交付' }}
        steps={[
          { title: '询价受理', owner: '销售', state: 'done' },
          { title: '报价建行', owner: '销售 / 工程', state: 'current' },
          { title: '审核确认', owner: '主管' },
          { title: '转订单', owner: '销售 / 跟单' },
          { title: '交付结算', owner: '计划 / 财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '报价单', value: summary?.orders ?? 0 },
              { label: '明细行', value: summary?.lines ?? 0 },
              { label: '客户', value: summary?.customers ?? 0 },
              { label: '加工价合计', value: summary?.feeTotal ?? 0, tone: 'green' },
              { label: '有工艺路线', value: `${summary?.linesWithRoute ?? 0} 行` },
              { label: '有议价备注', value: `${summary?.linesWithRemark ?? 0} 行`, tone: 'amber' },
            ]}
          />
        }
      >

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(keyword.trim());
        }}
      >
        <label htmlFor="q-kw">单号</label>
        <input
          id="q-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="报价单号"
          autoComplete="off"
        />
        <label htmlFor="q-cust">客户</label>
        <select
          id="q-cust"
          value={customerCode}
          onChange={(e) => {
            setCustomerCode(e.target.value);
            setPage(1);
          }}
        >
          <option value="">全部客户</option>
          {customers.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} {c.name}
            </option>
          ))}
        </select>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {(applied || customerCode) && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied('');
              setCustomerCode('');
              setPage(1);
            }}
          >
            清除
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      )}

      <ProtoSection title="报价单列表" meta={`共 ${total} 张`} lead={`一行 = 一条明细，不是一张单。单头字段（客户/报价时间/状态/审核人）在每行重复——原实现把 ${summary?.lines ?? '—'} 行报成 ${summary?.lines ?? '—'} 张单，真实只有 ${summary?.orders ?? '—'} 张。`}>
        <div className="table-scroll">
          <table data-testid="quotation-table">
            <thead>
              <tr>
                <th>单号</th>
                <th>报价时间</th>
                <th>客户</th>
                <th className="number">行数</th>
                <th className="number">产品数</th>
                <th className="number">加工价合计</th>
                <th>状态</th>
                <th>审核人</th>
                <th>工艺/备注</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.length > 0 ? (
                orders.map((o) => (
                  <tr key={o.id} data-testid={`quotation-row-${o.orderNo}`}>
                    <td>{o.orderNo}</td>
                    <td>{o.quotedOn || '—'}</td>
                    <td>{o.customerName || o.customerCode}</td>
                    <td className="number">{o.lineCount}</td>
                    <td className="number">{o.productCount}</td>
                    <td className="number">{o.feeTotal.toFixed(2)}</td>
                    <td>{o.statusLabel}</td>
                    <td>{o.auditor || '—'}</td>
                    <td>
                      {o.lineWithRoute > 0 || o.lineWithRemark > 0 ? (
                        <span>
                          {o.lineWithRoute > 0 ? `工艺 ${o.lineWithRoute}` : ''}
                          {o.lineWithRoute > 0 && o.lineWithRemark > 0 ? ' · ' : ''}
                          {o.lineWithRemark > 0 ? `备注 ${o.lineWithRemark}` : ''}
                        </span>
                      ) : (
                        <span className="subtle">—</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={selectedNo === o.orderNo ? undefined : 'ghost'}
                        onClick={() => void openDetail(o.orderNo)}
                      >
                        明细
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的报价单'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="报价单分页">
          <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </button>
          <span className="pager-page">
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            className="pager-step"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            下一页
          </button>
          <span className="pager-meta">
            共 {total} 张 · 每页 {PAGE_SIZE} 张
          </span>
        </div>
      </ProtoSection>

      <ProtoSection
        title={`明细${detail ? ` · ${detail.orderNo}` : ''}`}
        meta={detail ? `${detail.total} 行` : undefined}
        bleed={false}
        lead={
          detail ? (
            <>
              {detail.quotedOn} · 客户 {detail.customerCode} · {statusLabel(detail.statusRaw)}
              {detail.auditor ? ` · 审核 ${detail.auditor}（${detail.auditedOn}）` : ''} · 加工价合计{' '}
              <strong>{detail.feeTotal.toFixed(2)}</strong>
            </>
          ) : (
            '先在上面点某张单的「明细」。'
          )
        }
      >
        {detailLoading && <p className="subtle">正在读取明细…</p>}
        {detail && (
          <>
            <div className="table-scroll">
              <table data-testid="lines-table">
                <thead>
                  <tr>
                    <th className="number">行</th>
                    <th>物料</th>
                    <th>型材号</th>
                    <th>表面材质</th>
                    <th>颜色</th>
                    <th className="number">长度</th>
                    <th className="number">膜厚</th>
                    <th className="number">加工价</th>
                    <th>工艺路线</th>
                    <th>议价备注</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.items.map((l) => (
                    <tr key={`${l.lineNo}-${l.materialCode}`}>
                      <td className="number">{l.lineNo}</td>
                      <td>{l.materialCode}</td>
                      <td>{l.moldNo || '—'}</td>
                      <td>{l.surface || '—'}</td>
                      <td>{l.color || '—'}</td>
                      <td className="number">{l.length > 0 ? l.length.toFixed(1) : '—'}</td>
                      <td className="number">{l.film > 0 ? l.film.toFixed(3) : '—'}</td>
                      <td className="number">{l.fee.toFixed(2)}</td>
                      <td>
                        {l.route ? (
                          <span>{routeSteps(l.route).join(' → ')}</span>
                        ) : (
                          <span className="subtle">未填</span>
                        )}
                      </td>
                      <td>{l.remark || <span className="subtle">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <dl className="kv">
          <dt>一行 = 一条明细，不是一张单</dt>
          <dd>
            <code>结算价</code> 一行就是一条报价明细，单头字段（客户/报价时间/状态/审核人）
            在每一行上重复。原实现把每行当成一张单，于是 {summary?.lines ?? '—'} 行被报成 {summary?.lines ?? '—'} 张单 —— 真实只有 {summary?.orders ?? '—'} 张。
          </dd>
          <dt>加工价取 totalFee</dt>
          <dd>
            明细里的价格是 <code>总费用</code>（总费用→加工价）。
            表面材质（实测全是 6063）、膜厚，
            这两个原实现分别被当成了数量和名称。
          </dd>
          <dt>不换算税额</dt>
          <dd>
            现有数据没有税率表，只有含税/不含税两态标记（<code>含税标记</code>），
            硬算税额等于编数。要看含税/不含税混标的影响，去「报价价税核对」页。
          </dd>
          <dt>行金额不跨单加总</dt>
          <dd>
            不同物料的单价计量单位不一致，跨单相加会得出没有意义的数。
            这里只给单内合计，状态栏那个合计是全部明细行的总和，仅作量级参考。
          </dd>
          <dt>价期全部是占位</dt>
          <dd>
            <code>计划开始日</code> / <code>计划完成日</code> 全部行都是 2000-01-01，
            等于没设有效期。同一物料有多条报价时，无法判断哪条当前生效。
          </dd>
          <dt>工艺路线与备注覆盖率</dt>
          <dd>
            <code>工艺明细</code>（工艺路线）27/74 有值、<code>备注</code>（议价备注）51/74 有值。
            缺的显示「未填」，不做推测。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default QuotationPage;
