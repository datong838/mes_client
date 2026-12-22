import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import './purchaseOrderReviewSplit.css';

/**
 * D.page.purchaseOrderReviewDraft —— 采购单评审
 *
 * 业务位置：采购链的**下单复核关口**。上游是请购/缺料（备料缺口页），
 * 下游是到货收货（采购到货跟进）。这页要回答一件事：
 *   这 4,069 张采购单里，哪些"能确认该买、价格也清楚"，哪些还缺关键信息不能放行。
 *
 * 三个真实缺口（2026-12-04 实测，页面就围绕它们做）：
 *   ① 单头金额缺失：3,391/4,069 张（83.3%）的 cgzje = 0。
 *      有值的 678 张合计 1,399.99 万，且单头金额与行汇总在已填单上完全一致
 *      （抽样 98,000=98,000 / 980=980 / 98=98），所以不是口径不同，是没汇总。
 *   ② 有行无单价：1,450 张单、3,556 行 cgxj = 0 —— 有量无价，评审不能确认成本。
 *   ③ 有行未收货：234 张单、366 行 shsl = 0。
 *
 * 有意不给的数：
 *   · 不给「采购金额合计」的行汇总版。明细行 cgxj 单位不统一（中位 1、p99 20,740、最大 115 万），
 *     直接 sum(数量×单价) 会得出 44.28 亿，比单头合计大 3,164 倍，是假数。
 *   · 不做「提交评审」按钮 —— 老库没有采购评审单实体，服务端也没有这条写通道。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export type ReviewView = 'all' | 'zero-head' | 'zero-price' | 'not-received';

export interface PurchaseOrderRow {
  id: string;
  orderNo: string;
  statusRaw: string;
  orderedOn: string;
  headAmount: number;
  lineCount: number;
  zeroPriceLines: number;
  notReceivedLines: number;
  lastDueDate: string;
  createdBy: string;
}

export interface PurchaseSummary {
  orders: number;
  zeroHeadOrders: number;
  headFilledOrders: number;
  headAmountTotal: number;
  lineCount: number;
  zeroPriceLines: number;
  notReceivedLines: number;
}

export interface PurchaseOrderPage {
  items: PurchaseOrderRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: PurchaseSummary;
  filters: { view: string; keyword: string | null };
  note?: string;
}

export interface PurchaseLine {
  lineNo: string;
  materialCode: string;
  spec: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  demandDate: string;
  receivedQty: number;
  receiveRate: number;
  statusRaw: string;
  remark: string;
}

export interface PurchaseOrderDetail {
  orderNo: string;
  orderedOn: string;
  createdBy: string;
  statusRaw: string;
  headAmount: number;
  lineAmount: number;
  items: PurchaseLine[];
  total: number;
  note?: string;
}

export interface PurchaseApi {
  list(params: { page: number; pageSize: number; view: ReviewView; keyword?: string }): Promise<PurchaseOrderPage>;
  detail(orderNo: string): Promise<PurchaseOrderDetail>;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function normalizeRow(raw: Record<string, unknown>): PurchaseOrderRow {
  return {
    id: String(raw.id ?? raw.orderNo ?? ''),
    orderNo: String(raw.orderNo ?? ''),
    statusRaw: String(raw.statusRaw ?? ''),
    orderedOn: String(raw.orderedOn ?? '').slice(0, 10),
    headAmount: n(raw.headAmount),
    lineCount: n(raw.lineCount),
    zeroPriceLines: n(raw.zeroPriceLines),
    notReceivedLines: n(raw.notReceivedLines),
    lastDueDate: String(raw.lastDueDate ?? '').slice(0, 10),
    createdBy: String(raw.createdBy ?? ''),
  };
}

/** 金额显示：0 一律显示「未填」，而不是 0.00——后者会被误读成"这单不要钱" */
export function amountText(v: number): string {
  if (!v) return '未填';
  return v.toFixed(2);
}

/** 单子的评审结论：有硬缺口就点出来，没有就说清"能确认什么、不能确认什么" */
export interface OrderReviewHint {
  level: 'block' | 'warn' | 'ok';
  text: string;
}

export function reviewHint(
  row: Pick<PurchaseOrderRow, 'headAmount' | 'zeroPriceLines' | 'notReceivedLines' | 'lineCount'>,
): OrderReviewHint {
  if (row.zeroPriceLines > 0) {
    return { level: 'block', text: `有 ${row.zeroPriceLines} 行没填单价，成本无法确认` };
  }
  if (row.headAmount === 0) {
    return { level: 'warn', text: '单头金额未填，需按行核对' };
  }
  if (row.notReceivedLines === row.lineCount && row.lineCount > 0) {
    return { level: 'warn', text: '整单未收货' };
  }
  if (row.notReceivedLines > 0) {
    return { level: 'warn', text: `${row.notReceivedLines} 行未收货` };
  }
  return { level: 'ok', text: '单据完整' };
}

export const VIEWS: Array<{ key: ReviewView; label: string }> = [
  { key: 'all', label: '全部采购单' },
  { key: 'zero-head', label: '金额缺失' },
  { key: 'zero-price', label: '有行无单价' },
  { key: 'not-received', label: '有行未收货' },
];

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export function createHttpPurchaseApi(baseUrl = ''): PurchaseApi {
  const root = baseUrl.replace(/\/$/, '');
  return {
    async list(params) {
      const qs = new URLSearchParams();
      qs.set('page', String(params.page));
      qs.set('pageSize', String(params.pageSize));
      qs.set('view', params.view);
      if (params.keyword) qs.set('keyword', params.keyword);
      const res = await fetch(`${root}/api/tnet/purchase/orders?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const items = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
      const sm = (raw.summary ?? {}) as Record<string, unknown>;
      return {
        items: items.map(normalizeRow),
        total: n(raw.total),
        page: n(raw.page) || params.page,
        pageSize: n(raw.pageSize) || params.pageSize,
        summary: {
          orders: n(sm.orders),
          zeroHeadOrders: n(sm.zeroHeadOrders),
          headFilledOrders: n(sm.headFilledOrders),
          headAmountTotal: n(sm.headAmountTotal),
          lineCount: n(sm.lineCount),
          zeroPriceLines: n(sm.zeroPriceLines),
          notReceivedLines: n(sm.notReceivedLines),
        },
        filters: (raw.filters ?? { view: params.view, keyword: null }) as PurchaseOrderPage['filters'],
        note: typeof raw.note === 'string' ? raw.note : undefined,
      };
    },
    async detail(orderNo) {
      const res = await fetch(`${root}/api/tnet/purchase/orders/${encodeURIComponent(orderNo)}/lines`, {
        headers: { Accept: 'application/json' },
      });
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(body.message ?? `HTTP ${res.status}`));
      return body as unknown as PurchaseOrderDetail;
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

const PAGE_SIZE = 20;

export interface PurchaseOrderReviewDraftProps {
  /** 合并页内渲染：撤掉旧跨页页签与自写采购链，段导航由合并页统一给出 */
  embedded?: boolean;
  api?: PurchaseApi;
}

export function PurchaseOrderReviewDraft(props: PurchaseOrderReviewDraftProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const api = useMemo<PurchaseApi>(() => props.api ?? createHttpPurchaseApi(''), [props.api]);

  const [view, setView] = useState<ReviewView>('all');
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState<{ view: ReviewView; keyword: string }>({ view: 'all', keyword: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PurchaseOrderPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<PurchaseOrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const openDetail = useCallback(
    async (orderNo: string): Promise<void> => {
      if (!orderNo) return;
      setDetailLoading(orderNo);
      setDetailError(null);
      try {
        setDetail(await api.detail(orderNo));
      } catch (err) {
        setDetail(null);
        setDetailError(err instanceof Error ? err.message : String(err));
      } finally {
        setDetailLoading(null);
      }
    },
    [api],
  );

  const load = useCallback(
    async (targetPage: number, filter: { view: ReviewView; keyword: string }): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.list({
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: filter.view,
          keyword: filter.keyword || undefined,
        });
        setData(res);
        // 列表—明细同屏：加载后默认选中本页第一条，右侧立即出明细。
        const first = res.items[0]?.orderNo;
        if (first) void openDetail(first);
        else { setDetail(null); setDetailError(null); }
      } catch (err) {
        setData(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [api, openDetail],
  );

  useEffect(() => {
    void load(page, applied);
  }, [load, page, applied]);

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    setApplied({ view, keyword: keyword.trim() });
  };

  const pickView = (key: ReviewView): void => {
    setView(key);
    setPage(1);
    setApplied({ view: key, keyword: applied.keyword });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const sm = data?.summary;
  const pct = (v: number, base: number): string => (base > 0 ? `${((v / base) * 100).toFixed(1)}%` : '—');
  const viewCount = (key: ReviewView): number => {
    if (!sm) return 0;
    if (key === 'zero-head') return sm.zeroHeadOrders;
    if (key === 'zero-price') return sm.zeroPriceLines;
    if (key === 'not-received') return sm.notReceivedLines;
    return sm.orders;
  };

  return (
    <div className="purchase-order-review">
      <ProtoPage
        eyebrow="采购单评审"
        title="采购单评审"
        hint={<>逐单看采购单能不能放行：单头金额填了没有、行有没有单价、货收齐没有。数字都来自采购单与明细行本身，不含估算。<strong>看清接力比看清金额更重要</strong>——这一笔卡在谁手上、下一步交给谁。</>}
        tabs={embedded ? undefined : [
          { label: '采购单评审（本步骤）', path: '/purchase/order-review', current: true },
          { label: '同物料多供应商比价', path: '/purchase/supplier-comparison' },
          { label: '采购交期跟进', path: '/purchase/delivery-followup' },
          { label: '采购到货跟进', path: '/purchase/journeys' },
        ]}
        stepLabel={embedded ? undefined : { title: '采购链', note: '比价 → 评审批准 → 下单 → 交期跟进 → 到货' }}
        steps={embedded ? undefined : [
          { title: '来价与比价', owner: '采购', state: 'done' },
          { title: '评审批准', owner: '采购 / 财务', state: 'current' },
          { title: '采购下单', owner: '采购' },
          { title: '交期跟进', owner: '采购 / 供应商' },
          { title: '到货收货', owner: '仓库' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot blue" />
          采购单 {sm?.orders ?? 0} 张 · 明细 {sm?.lineCount ?? 0} 行
        </span>
        <span>
          <i className={(sm?.zeroHeadOrders ?? 0) > 0 ? 'dot amber' : 'dot green'} />
          单头金额缺失 {sm?.zeroHeadOrders ?? 0}（{pct(sm?.zeroHeadOrders ?? 0, sm?.orders ?? 0)}）
        </span>
        <span>
          <i className={(sm?.zeroPriceLines ?? 0) > 0 ? 'dot amber' : 'dot green'} />
          有行无单价 {sm?.zeroPriceLines ?? 0} 行
        </span>
        <span>
          <i className="dot" />
          行未收货 {sm?.notReceivedLines ?? 0} 行
        </span>
        <span>
          <i className="dot" />
          已填单头金额合计 {(sm?.headAmountTotal ?? 0).toFixed(2)}
        </span>
      </div>

      <div className="toolbar">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            className={applied.view === v.key ? 'primary' : undefined}
            onClick={() => pickView(v.key)}
          >
            {v.label}（{viewCount(v.key)}）
          </button>
        ))}
      </div>

        <ProtoSection title="按采购单查询" bleed={false} meta="只读评审">
      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="por-kw">查单</label>
        <input
          id="por-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="采购单号或制单人"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {applied.keyword && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied({ view: applied.view, keyword: '' });
              setPage(1);
            }}
          >
            清除关键词
          </button>
        )}
      </form>
        </ProtoSection>

      {error && (
        <div className="notice" role="alert">
          读取失败：{error}
        </div>
      )}

      {detailError && (
        <div className="notice" role="alert">
          明细读取失败：{detailError}
        </div>
      )}

      <div className="por-split">
        {data && (
        <ProtoSection
          className="por-list"
          title={`${VIEWS.find((v) => v.key === applied.view)?.label ?? '采购单'}${applied.keyword ? ` · 关键词「${applied.keyword}」` : ''}`}
          meta={`共 ${data?.total ?? 0} 张 · 点单据看明细`}
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>采购单号</th>
                  <th>制单日</th>
                  <th>制单人</th>
                  <th>状态</th>
                  <th className="number">单头金额</th>
                  <th className="number">行数</th>
                  <th className="number">无价行</th>
                  <th className="number">未收行</th>
                  <th>最迟需求日</th>
                  <th>评审提示</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length > 0 ? (
                  data.items.map((r) => {
                    const hint = reviewHint(r);
                    return (
                      <tr
                        key={r.orderNo}
                        className={detail?.orderNo === r.orderNo ? 'is-active' : undefined}
                        onClick={() => void openDetail(r.orderNo)}
                      >
                        <td>
                          <button
                            type="button"
                            className="link"
                            aria-pressed={detail?.orderNo === r.orderNo}
                            disabled={detailLoading === r.orderNo}
                            onClick={(e) => { e.stopPropagation(); void openDetail(r.orderNo); }}
                          >
                            {r.orderNo}
                          </button>
                        </td>
                        <td>{r.orderedOn || '—'}</td>
                        <td>{r.createdBy || '—'}</td>
                        <td>{r.statusRaw || '—'}</td>
                        <td className="number">{amountText(r.headAmount)}</td>
                        <td className="number">{r.lineCount}</td>
                        <td className="number">{r.zeroPriceLines}</td>
                        <td className="number">{r.notReceivedLines}</td>
                        <td>{r.lastDueDate || '—'}</td>
                        <td>
                          <span className={hint.level === 'ok' ? 'badge success' : 'badge'}>
                            <i className="dot" />
                            {hint.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={10} className="subtle">
                      该筛选下没有采购单
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pager" role="group" aria-label="采购单分页">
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
              共 {data.total} 张 · 每页 {PAGE_SIZE} 张
            </span>
          </div>
        </ProtoSection>
        )}

        <ProtoSection
          className="por-detail"
          title={detail ? `采购单 ${detail.orderNo} 明细` : '采购单明细'}
          bleed={false}
          meta={detail ? `${detail.total} 行` : ''}
        >
          {!detail ? (
            <p className="por-empty" role="status">
              {detailLoading ? '正在读取明细…' : '点左侧任一采购单，这里显示它的明细'}
            </p>
          ) : (
            <>
          <dl className="por-detail-facts">
            <div><dt>制单</dt><dd>{detail.orderedOn || '—'} · {detail.createdBy || '—'}</dd></div>
            <div><dt>单头金额</dt><dd>{amountText(detail.headAmount)}</dd></div>
            <div><dt>行汇总</dt><dd>{detail.lineAmount.toFixed(2)}（仅供参考）</dd></div>
            <div><dt>明细行</dt><dd>{detail.total} 行</dd></div>
          </dl>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>行号</th>
                  <th>物料代码</th>
                  <th>规格</th>
                  <th className="number">数量</th>
                  <th className="number">单价</th>
                  <th className="number">金额</th>
                  <th>需求日</th>
                  <th className="number">已收</th>
                  <th className="number">收货率</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {detail.items.length > 0 ? (
                  detail.items.map((l) => (
                    <tr key={`${l.lineNo}-${l.materialCode}`}>
                      <td>{l.lineNo}</td>
                      <td>{l.materialCode}</td>
                      <td>{l.spec || '—'}</td>
                      <td className="number">{l.quantity.toFixed(2)}</td>
                      <td className="number">{l.unitPrice ? l.unitPrice.toFixed(2) : '未填'}</td>
                      <td className="number">{l.amount.toFixed(2)}</td>
                      <td>{l.demandDate || '—'}</td>
                      <td className="number">{l.receivedQty.toFixed(2)}</td>
                      <td className="number">{l.receiveRate.toFixed(1)}%</td>
                      <td>{l.statusRaw || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={10} className="subtle">
                      这张单没有明细行
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {detail.note && <p className="subtle">{detail.note}</p>}
          <div className="por-detail-foot">
            <small>下一步</small>
            <p>批准来价不等于采购行自动改价；放行前逐单核单头金额与行单价，再看交期跟进。</p>
            <a className="button" href="#/purchase/delivery-followup">看交期跟进</a>
          </div>
            </>
          )}
        </ProtoSection>
      </div>

      <ProtoSection title="口径说明" bleed={false} meta="口径说明">
        <table className="wrap-cells">
          <thead>
            <tr>
              <th>为什么这么算</th>
              <th>实测依据</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>金额只认单头</td>
              <td>
                单头 cgzje 有值的单在已填单上合计与行「数量×单价」汇总完全一致
                （抽样 98,000=98,000 / 980=980 / 98=98），说明只是没汇总，不是口径差异。
              </td>
            </tr>
            <tr>
              <td>不给行金额合计</td>
              <td>
                明细行 cgxj 单位不统一（中位 1、p99 20,740、最大 1,150,000），
                直接 sum(数量×单价) 会得到 44.28 亿，比单头合计大 3,164 倍，是假数。
              </td>
            </tr>
            <tr>
              <td>「未填」不显示 0.00</td>
              <td>金额 0 会被读成「这单不要钱」，实际是没录；统一显示「未填」。</td>
            </tr>
            <tr>
              <td>不做提交评审</td>
              <td>现有数据没有采购评审单实体，服务端也没有这条写通道；本页只做核对，不产生审批动作。</td>
            </tr>
          </tbody>
        </table>
        {data?.note && <p className="subtle">{data.note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PurchaseOrderReviewDraft;
