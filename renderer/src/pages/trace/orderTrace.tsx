/**
 * 订单主线穿透
 *
 * 用途：给一条订单号，把「订单 → 生产 → 发货 → 结算」四个环节的实到量并排看，
 * 用来验收主线是否真的串起来（不是看单页有没有数据）。
 *
 * 数据来源：GET /api/tnet/page/orderTrace?orderNo=xxx（服务端按真实外键聚合）。
 * 缺口显示纪律：某一环是 0 就直接显示 0 并标注原因，不藏、不用「—」模糊掉。
 *
 * 命名注意（坑 161）：类名不要出现 tag/chip/badge/pill/stat/kpi 这些子串——
 * concepts.css 用 [class*='tag'] 之类做通用徽章样式，`.trace-stage` 里正好含 "tag"，
 * 结果四张卡片被套成米黄色小标签。这里统一改成 ot-* 前缀规避。
 */
import React from 'react';
import { statusLabel } from '../../lib/statusLabel.js';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../components/ProtoLayout.js';

interface TracePayload {
  orderNo: string;
  order: {
    orderNo: string;
    orderedOn: string;
    dueOn: string;
    status: string;
    customerCode: string;
    customerName: string;
    customerMissing: boolean;
  };
  lines: { count: number; qty: number; priced: number };
  production: { orders: number; operations: number; plannedQty: number };
  delivery: { deliveries: number; lines: number; weightKg: number };
  settlement: { count: number };
  notes?: string[];
}

const n = (v: number, d = 2): string => v.toLocaleString('zh-CN', { maximumFractionDigits: d });

export const OrderTracePage: React.FC = () => {
  const [input, setInput] = React.useState('2025040314');
  const [query, setQuery] = React.useState('2025040314');
  const [data, setData] = React.useState<TracePayload | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!query) return;
    let alive = true;
    setLoading(true);
    setError('');
    fetch(`/api/tnet/page/orderTrace?orderNo=${encodeURIComponent(query)}`, {
      headers: { Accept: 'application/json' },
    })
      .then(async (r) => {
        const body = (await r.json().catch(() => ({}))) as Record<string, unknown>;
        if (!r.ok) throw new Error(String(body?.message ?? `HTTP ${r.status}`));
        // 2026-12-04：后端曾以 HTTP 200 返回 {code:'ORDER_NOT_FOUND'}（pageFail 被 return），
        // 前端只判 r.ok 就把错误体当 TracePayload → data.lines.count 直接 TypeError。
        const isObj = (v: unknown): boolean => typeof v === 'object' && v !== null && !Array.isArray(v);
        if (!(isObj(body.order) && isObj(body.lines) && isObj(body.production) && isObj(body.delivery) && isObj(body.settlement))) {
          const code = typeof body.code === 'string' ? body.code : 'BAD_RESPONSE';
          const msg = typeof body.message === 'string' ? body.message : '订单穿透接口返回结构异常';
          throw new Error(`${msg}（${code}）`);
        }
        return body as unknown as TracePayload;
      })
      .then((b) => alive && setData(b))
      .catch((e: Error) => alive && (setData(null), setError(e.message)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [query]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = input.trim();
    if (v) setQuery(v);
  };

  const stages = data
    ? [
        {
          key: 'order',
          title: '订单',
          href: '#/planning/order-outcome',
          value: `${n(data.lines.count, 0)} 行`,
          sub: `订货 ${n(data.lines.qty, 2)} · 有价 ${n(data.lines.priced, 0)} 行`,
          ok: data.lines.count > 0,
        },
        {
          key: 'prod',
          title: '生产',
          href: '#/x/shop-floor',
          value: `${n(data.production.orders, 0)} 张工单`,
          sub: `${n(data.production.operations, 0)} 道作业 · 计划 ${n(data.production.plannedQty, 2)}`,
          ok: data.production.orders > 0,
        },
        {
          key: 'delivery',
          title: '发货',
          href: '#/stock/warehouse-journey',
          value: `${n(data.delivery.deliveries, 0)} 张发货单`,
          sub: `${n(data.delivery.lines, 0)} 行明细 · 计重 ${n(data.delivery.weightKg, 3)} kg`,
          ok: data.delivery.deliveries > 0,
        },
        {
          key: 'settle',
          title: '结算',
          href: '#/finance/settlement-source',
          value: `${n(data.settlement.count, 0)} 笔`,
          sub: data.settlement.count === 0 ? '老系统结算未承接（trade_settlement 空表）' : '已承接',
          ok: data.settlement.count > 0,
        },
      ]
    : [];

  return (
    <div className="ot-page">
      <ProtoPage
        eyebrow="TRACE-01 / 订单主线穿透"
        title="订单主线穿透"
        hint={
          <>
            输入订单号，一次看全「订单 → 生产 → 发货 → 结算」。数字来自真实外键聚合，缺哪一环会直接标出来。
          </>
        }
        tabs={[
          { label: '订单主线穿透', path: '/trace/order', current: true },
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '订单链路走查', path: '/order/link-audit' },
          { label: '交付风险池', path: '/order/delivery-risk' },
        ]}
        steps={[
          { title: '接到订单', owner: '销售' },
          { title: '排产备料', owner: '计划' },
          { title: '生产完工', owner: '车间', state: 'current' },
          { title: '发货出库', owner: '仓库' },
          { title: '对账结算', owner: '财务' },
        ]}
        status={
          data ? (
            <ProtoStatus
              items={[
                { label: '订单号', value: data.order.orderNo, tone: 'blue' },
                { label: '状态', value: statusLabel(data.order.status) },
                { label: '交期', value: data.order.dueOn || '—' },
                { label: '问题提示', value: `${data.notes?.length ?? 0} 条`, tone: (data.notes?.length ?? 0) > 0 ? 'amber' : 'green' },
              ]}
            />
          ) : null
        }
        notice={
          error ? (
            <div className="notice" role="alert">
              <span>{error}</span>
            </div>
          ) : undefined
        }
      >
      <form className="toolbar" onSubmit={submit}>
        <label>
          订单号
          <input
            type="text"
            value={input}
            placeholder="如 2025040314"
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '穿透'}
        </button>
        <span className="ot-page__hint">输入格式：2025040314（26 行 / 1 工单 / 31 发货单）</span>
      </form>

      {data ? (
        <>
          <ProtoSection title="订单信息" bleed={false} meta="订单头">
          <section className="ot-head">
            <div className="ot-head__main">
              <h2>{data.order.orderNo}</h2>
              <div className="ot-head__meta">
                <span>
                  客户：
                  {data.order.customerMissing ? (
                    <em className="ot-warn">未承接（占位客户）</em>
                  ) : (
                    `${data.order.customerCode} · ${data.order.customerName}`
                  )}
                </span>
                <span>下单：{data.order.orderedOn || '—'}</span>
                <span>交期：{data.order.dueOn || '—'}</span>
                <span>状态：{statusLabel(data.order.status)}</span>
              </div>
            </div>
          </section>
          </ProtoSection>

          <ProtoSection
            title="主线节点"
            meta="订单 → 生产 → 发货 → 结算"
            bleed={false}
            lead="节点值为 0 或「未承接」时，说明这一环没落地：没排产、没发货、没开票。看链条先找断点，再回头查单。"
          >
          <section className="ot-lanes">
            {stages.map((s, i) => (
              <React.Fragment key={s.key}>
                <a
                  className={s.ok ? 'ot-node is-ok' : 'ot-node'}
                  href={s.href}
                  title={`打开${s.title}相关页面`}
                >
                  <span className="ot-node__title">{s.title}</span>
                  <strong className="ot-node__value">{s.value}</strong>
                  <span className="ot-node__sub">{s.sub}</span>
                </a>
                {i < stages.length - 1 ? <span className="ot-arrow">→</span> : null}
              </React.Fragment>
            ))}
          </section>

          <section className="ot-links">
            <span className="ot-links__label">相关主线：</span>
            <a href="#/purchase/journeys">采购到货跟进</a>
            <a href="#/stock/warehouse-task-route">仓储任务</a>
            <a href="#/order/batch-planning">分批排产</a>
          </section>

          </ProtoSection>

          {data.notes?.length ? (
            <ProtoSection title="口径与问题提示" bleed={false} meta={`${data.notes.length} 条`}>
              <ul className="ot-notes">
                {data.notes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </ProtoSection>
          ) : null}
        </>
      ) : null}

        <ProtoSection title="这页的口径" bleed={false} meta="2 条">
          <p>
            <strong>穿透是靠外键连起来的。</strong> 每一环的数字都来自真实外键聚合。某一环为 0 不代表业务没做，可能是这单压根没建关联——那就是数据质量问题，要补单而不是改数。
          </p>
          <p>
            <strong>「未承接（占位客户）」要单独处理。</strong> 这是历史导入留下的占位客户，说明订单没绑真实客户。发货、开票、收款都会因此挂错账。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
};
