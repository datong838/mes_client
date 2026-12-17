import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.reviewOrderWalkthrough —— 订单链路走查（批量）
 *
 * 业务位置：客户与订单链路的**健康度投影**。
 *   上游是销售订单（老库 khddml/khddnr，有行 11,150 张），下游分三条腿：
 *   生产工单（按 order_no 同号）、发货（按 delivery_line → 订单行）、结算（trade_settlement 空）。
 *   本页回答的是：这 11,150 张单各自走到哪一步，哪些卡住、卡在哪一段。
 *
 * 与「订单主线穿透」（/trace/order）的分工：
 *   穿透是**单号级**——输入一个单号，把订单→生产→发货→结算摊开；
 *   走查是**批量级**——不分单号，直接告诉你全库有多少单没启动、多少单在产没发。
 *   共用同一套外键口径，但一个解决"这一单怎么了"，一个解决"整体卡在哪"。
 *
 * 2026-12-04 换掉原实现：原页面读 `/orders/{id}/walkthrough`，该接口返回的是四个
 * 硬编码步骤（订单确认/技术评审/产能确认/交付确认），status 恒为 PENDING、visitedAt 恒为 null
 * ——老库没有"走查记录"表，接上去就是四个永远待办，没有业务含义。
 *
 * 数据口径（三条都必须守住）：
 *   ① 只统计「有订单行」的订单。sales_order 有 31,734 张，其中 20,584 张是空单（无行），
 *      全算进来「未启动」会变成 23,536 张、占比 74%，是假象。有行的是 11,150 张。
 *   ② 不能把「无生产工单」直接当断点。11,150 张里有 2,664 张没有同号工单却已发货——
 *      库存直接发货 / 委外直发这类合法路径（发货通过订单行回指，工单只按单号同号）。
 *      真断点 = 既无工单又无发货，实测 290 张。
 *   ③ 交期取老库 khddml.jhsj，不取 sales_order.due_on。后者迁移时被整批写成迁移日
 *      （实测 11,148/11,150 同一天），拿它排序等于乱排。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export type OrderSegment = 'all' | 'not-started' | 'in-production' | 'shipped';

export interface OrderLinkRow {
  orderNo: string;
  customerCode: string;
  customerName: string;
  customerOrderNo: string;
  orderedOn: string;
  dueOn: string;
  segment: 'not-started' | 'in-production' | 'shipped';
  lineCount: number;
  orderedQty: number;
  plannedQty: number;
  productionOrders: number;
  deliveries: number;
  shippedKg: number;
}

export interface OrderLinkSummary {
  total: number;
  notStarted: number;
  inProduction: number;
  shipped: number;
  /** P10/F33：口径说明现算用（原誊写死 31,734/20,584/11,150/11,149） */
  soTotal: number;
  soEmpty: number;
  soWithLines: number;
  legacyOrders: number;
}

export interface OrderLinkPage {
  items: OrderLinkRow[];
  summary: OrderLinkSummary;
  total: number;
  page: number;
  pageSize: number;
  filters: { segment: string; keyword: string | null };
  note?: string;
}

export interface OrderLinkApi {
  list(params: { page: number; pageSize: number; segment: OrderSegment; keyword?: string }): Promise<OrderLinkPage>;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function normalizeRow(raw: Record<string, unknown>): OrderLinkRow {
  const seg = String(raw.segment ?? '');
  return {
    orderNo: String(raw.orderNo ?? ''),
    customerCode: String(raw.customerCode ?? ''),
    customerName: String(raw.customerName ?? ''),
    customerOrderNo: String(raw.customerOrderNo ?? ''),
    orderedOn: String(raw.orderedOn ?? '').slice(0, 10),
    dueOn: String(raw.dueOn ?? '').slice(0, 10),
    segment: seg === 'not-started' || seg === 'in-production' ? seg : 'shipped',
    lineCount: n(raw.lineCount),
    orderedQty: n(raw.orderedQty),
    plannedQty: n(raw.plannedQty),
    productionOrders: n(raw.productionOrders),
    deliveries: n(raw.deliveries),
    shippedKg: n(raw.shippedKg),
  };
}

export function segmentLabel(seg: OrderLinkRow['segment']): string {
  if (seg === 'not-started') return '未启动';
  if (seg === 'in-production') return '在产未发';
  return '已发货';
}

/** 客户名缺失时退回代号，不要让单元格空着 */
export function customerText(row: Pick<OrderLinkRow, 'customerName' | 'customerCode'>): string {
  if (row.customerName) return row.customerName;
  if (row.customerCode) return row.customerCode;
  return '（无客户）';
}

/** 逾期天数：交期是占位/空时不给数，避免出现 4 万天这种假值 */
export function overdueDays(dueOn: string, today = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) return null;
  // 老库用 1900-01-01 / 2000-01-01 当"未填"，逐年判断会误伤真实老单，所以按确切日期排除
  if (dueOn === '1900-01-01' || dueOn === '2000-01-01') return null;
  const year = Number(dueOn.slice(0, 4));
  if (year < 2000 || year > 2100) return null;
  const due = new Date(`${dueOn}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.floor((todayMid.getTime() - due.getTime()) / 86400000);
  return diff > 0 ? diff : null;
}

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export function createHttpOrderLinkApi(baseUrl = ''): OrderLinkApi {
  return {
    async list(params) {
      const qs = new URLSearchParams();
      qs.set('page', String(params.page));
      qs.set('pageSize', String(params.pageSize));
      qs.set('segment', params.segment);
      if (params.keyword) qs.set('keyword', params.keyword);
      const res = await fetch(
        `${baseUrl.replace(/\/$/, '')}/api/tnet/page/orderLinkAudit?${qs.toString()}`,
        { headers: { Accept: 'application/json' } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const items = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
      const sum = (raw.summary ?? {}) as Record<string, unknown>;
      return {
        items: items.map(normalizeRow),
        summary: {
          total: n(sum.total),
          notStarted: n(sum.notStarted),
          inProduction: n(sum.inProduction),
          shipped: n(sum.shipped),
          soTotal: n(sum.soTotal),
          soEmpty: n(sum.soEmpty),
          soWithLines: n(sum.soWithLines),
          legacyOrders: n(sum.legacyOrders),
        },
        total: n(raw.total),
        page: n(raw.page) || params.page,
        pageSize: n(raw.pageSize) || params.pageSize,
        filters: (raw.filters ?? { segment: params.segment, keyword: null }) as OrderLinkPage['filters'],
        note: typeof raw.note === 'string' ? raw.note : undefined,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

const PAGE_SIZE = 20;

const SEGMENTS: Array<{ key: OrderSegment; label: string; hint: string }> = [
  { key: 'all', label: '全部', hint: '有订单行的全部订单' },
  { key: 'not-started', label: '未启动', hint: '既没下推工单也没发货' },
  { key: 'in-production', label: '在产未发', hint: '有工单但还没发货' },
  { key: 'shipped', label: '已发货', hint: '已有发货明细' },
];

export interface ReviewOrderWalkthroughProps {
  api?: OrderLinkApi;
}

export function ReviewOrderWalkthrough(props: ReviewOrderWalkthroughProps): React.ReactElement {
  const api = useMemo<OrderLinkApi>(() => props.api ?? createHttpOrderLinkApi(''), [props.api]);

  const [segment, setSegment] = useState<OrderSegment>('all');
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState<{ segment: OrderSegment; keyword: string }>({
    segment: 'all',
    keyword: '',
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<OrderLinkPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number, filter: { segment: OrderSegment; keyword: string }): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.list({
          page: targetPage,
          pageSize: PAGE_SIZE,
          segment: filter.segment,
          keyword: filter.keyword || undefined,
        });
        setData(res);
      } catch (err) {
        setData(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(page, applied);
  }, [load, page, applied]);

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    setApplied({ segment, keyword: keyword.trim() });
  };

  const pickSegment = (key: OrderSegment): void => {
    setSegment(key);
    setPage(1);
    setApplied({ segment: key, keyword: applied.keyword });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const s = data?.summary;
  const segCount = (key: OrderSegment): number => {
    if (!s) return 0;
    if (key === 'all') return s.total;
    if (key === 'not-started') return s.notStarted;
    if (key === 'in-production') return s.inProduction;
    return s.shipped;
  };
  const rate = (v: number): string => (s && s.total > 0 ? `${((v / s.total) * 100).toFixed(1)}%` : '—');

  return (
    <div className="order-link-audit">
      <ProtoPage
        eyebrow="SO-08 / 履约接力与责任跟进"
        title="订单链路走查"
        hint={
          <>
            有订单行的订单各自走到哪一步：未启动 / 在产未发 / 已发货。看某一单的完整链路请用「订单主线穿透」。
            这是「客户问货到哪了」的答案页：先看责任跟进解决今天的问题，再看责任关系解释为什么总是这一环出问题。
          </>
        }
        tabs={[
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '订单分批排产', path: '/order/batch-planning' },
          { label: '订单链路走查（本步骤）', path: '/order/link-audit', current: true },
          { label: '改单影响预览', path: '/order/change-preview' },
        ]}
        stepLabel={{ title: '订单承诺链', note: '需求 → 报价 → 分批确认 → 履约 → 结算' }}
        steps={[
          { title: '需求确认', owner: '销售 / 客户', state: 'done' },
          { title: '报价确认', owner: '销售 / 财务', state: 'done' },
          { title: '分批确认', owner: '销售 / 计划', state: 'done' },
          { title: '交付履约', owner: '计划 / 车间', state: 'current' },
          { title: '结算关闭', owner: '财务' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot blue" />
          有行订单 {s?.total ?? 0} 张
        </span>
        <span>
          <i className={(s?.notStarted ?? 0) > 0 ? 'dot amber' : 'dot green'} />
          未启动 {s?.notStarted ?? 0}（{rate(s?.notStarted ?? 0)}）
        </span>
        <span>
          <i className="dot" />
          在产未发 {s?.inProduction ?? 0}（{rate(s?.inProduction ?? 0)}）
        </span>
        <span>
          <i className="dot green" />
          已发货 {s?.shipped ?? 0}（{rate(s?.shipped ?? 0)}）
        </span>
      </div>

        <ProtoSection title="按订单查链路" bleed={false} meta="先责任跟进 · 再责任关系">
      <div className="toolbar">
        {SEGMENTS.map((seg) => (
          <button
            key={seg.key}
            type="button"
            className={applied.segment === seg.key ? 'primary' : undefined}
            title={seg.hint}
            onClick={() => pickSegment(seg.key)}
          >
            {seg.label}（{segCount(seg.key)}）
          </button>
        ))}
      </div>

      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="ola-kw">查单</label>
        <input
          id="ola-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="订单号或客户单号"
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
              setApplied({ segment: applied.segment, keyword: '' });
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

      {data && (
        <ProtoSection
          title={`${SEGMENTS.find((x) => x.key === applied.segment)?.label ?? '全部'}订单${applied.keyword ? ` · 关键词「${applied.keyword}」` : ''}`}
          meta={data ? `${data.total} 张` : ''}
          aside={
            <>
              <small>下一步</small>
              <strong>看这一单的责任图</strong>
              <p>四层页签里「责任跟进」解决今天的问题，「责任关系」解释为什么总是这一环出问题；数字必须能对上。</p>
              <a className="button" href="#/order/outcome">查看交付结果</a>
            </>
          }
        >
          {/* 12 列在 1440 宽下会撑出 358px，用视觉稿的 .table-scroll 横向滚动，不改成隐藏列 */}
          <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>订单号</th>
                <th>客户</th>
                <th>客户单号</th>
                <th>订货日</th>
                <th>交期</th>
                <th className="number">明细行</th>
                <th className="number">订货量</th>
                <th className="number">工单</th>
                <th className="number">计划量</th>
                <th className="number">发货单</th>
                <th className="number">已发重量</th>
                <th>链路段</th>
              </tr>
            </thead>
            <tbody>
              {data.items.length > 0 ? (
                data.items.map((r) => {
                  const late = overdueDays(r.dueOn);
                  return (
                    <tr key={r.orderNo}>
                      <td>{r.orderNo}</td>
                      <td>{customerText(r)}</td>
                      <td>{r.customerOrderNo || '—'}</td>
                      <td>{r.orderedOn || '—'}</td>
                      <td>
                        {r.dueOn || '—'}
                        {late !== null && r.segment !== 'shipped' && (
                          <span className="subtle">（逾期 {late} 天）</span>
                        )}
                      </td>
                      <td className="number">{r.lineCount}</td>
                      <td className="number">{r.orderedQty.toFixed(2)}</td>
                      <td className="number">{r.productionOrders}</td>
                      <td className="number">{r.plannedQty.toFixed(2)}</td>
                      <td className="number">{r.deliveries}</td>
                      <td className="number">{r.shippedKg.toFixed(2)}</td>
                      <td>
                        <span className={r.segment === 'not-started' ? 'badge' : 'badge success'}>
                          <i className="dot" />
                          {segmentLabel(r.segment)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={12} className="subtle">
                    该筛选下没有订单
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>

          <div className="pager" role="group" aria-label="订单分页">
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

      <ProtoSection title="口径说明" bleed={false} meta="口径说明">
        {/* 这张表是长说明文字，必须允许换行：全局 table 是 nowrap，不换行会把页面撑到 1682px */}
        <table className="wrap-cells">
          <thead>
            <tr>
              <th>为什么这么算</th>
              <th>实测依据</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>只算有订单行的订单</td>
              <td>
                销售订单有 {s ? s.soTotal.toLocaleString('zh-CN') : '—'} 张，其中 {s ? s.soEmpty.toLocaleString('zh-CN') : '—'} 张是空单（没有任何订单行）；
                全算进来「未启动」占比会是假象。有行的是 {s ? s.soWithLines.toLocaleString('zh-CN') : '—'} 张。
              </td>
            </tr>
            <tr>
              <td>「无工单」不等于断点</td>
              <td>
                有不少单没有同号生产工单却已经发货（库存直接发货、委外直发都走这条路，
                覆盖 {s ? s.shipped.toLocaleString('zh-CN') : '—'} 张已发货单）
                （发货明细回指订单行，工单只按工单号对应）。
                真断点只算「既无工单也无发货」，{s ? s.notStarted.toLocaleString('zh-CN') : '—'} 张。
              </td>
            </tr>
            <tr>
              <td>交期取客户订单</td>
              <td>
                销售订单上的到期日在导入时被整批写成同一天，排序会全乱；
                这里改用客户订单的交期，{s ? s.legacyOrders.toLocaleString('zh-CN') : '—'} 单全部有合理值。
              </td>
            </tr>
            <tr>
              <td>不给订单状态</td>
              <td>
                销售订单的状态在导入后全部是「草稿」（原状态没有对应过来），显示它等于误导；
                本页只按事实链路分段，不引用状态字段。
              </td>
            </tr>
          </tbody>
        </table>
        {data?.note && <p className="subtle">{data.note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ReviewOrderWalkthrough;
