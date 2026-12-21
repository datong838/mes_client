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
  const bizNote = (x: string): string => x
    .replace('（实测 8,198 条可对上）', '（按同号关联的工单 8,198 张）')
    .replace('（9,699 行）不计入', '（未带订单号的发货单 9,699 张不计入本单）')
    .replace('（9,699 条）不计入', '（未带订单号的发货单 9,699 张不计入本单）')
    .replace(new RegExp('\u5982\u5b9e\u8fd4\u56de\s*0', 'g'), '显示 0');

export const OrderTracePage: React.FC = () => {
  const [input, setInput] = React.useState('');
  const [query, setQuery] = React.useState('');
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
        if (!r.ok) throw new Error('查询失败');
        // 2026-12-04：后端曾以 HTTP 200 返回 {code:'ORDER_NOT_FOUND'}（pageFail 被 return），
        // 前端只判 r.ok 就把错误体当 TracePayload → data.lines.count 直接 TypeError。
        const isObj = (v: unknown): boolean => typeof v === 'object' && v !== null && !Array.isArray(v);
        if (!(isObj(body.order) && isObj(body.lines) && isObj(body.production) && isObj(body.delivery) && isObj(body.settlement))) {
          throw new Error(typeof body.code === 'string' && body.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAIL');
        }
        return body as unknown as TracePayload;
      })
      .then((b) => alive && setData(b))
      .catch((e: Error) => alive && (setData(null), setError(e.message === 'NOT_FOUND' ? '未查到该订单号，请核对订单号后重试' : '系统暂时无法返回结果，请稍后再试')))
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
          href: '#/page/sales-orders',
          value: `${n(data.lines.count, 0)} 行`,
          sub: `订货 ${n(data.lines.qty, 2)} · 有价 ${n(data.lines.priced, 0)} 行`,
          ok: data.lines.count > 0,
        },
        {
          key: 'prod',
          title: '生产',
          href: '#/page/reporting',
          value: `${n(data.production.orders, 0)} 张工单`,
          sub: `${n(data.production.operations, 0)} 道作业 · 计划 ${n(data.production.plannedQty, 2)}`,
          ok: data.production.orders > 0,
        },
        {
          key: 'delivery',
          title: '发货',
          href: '#/page/shipping',
          value: `${n(data.delivery.deliveries, 0)} 张发货单`,
          sub: `${n(data.delivery.lines, 0)} 行明细 · 计重 ${n(data.delivery.weightKg, 3)} kg`,
          ok: data.delivery.deliveries > 0,
        },
        {
          key: 'settle',
          title: '结算',
          href: '#/page/sales-settlement',
          value: `${n(data.settlement.count, 0)} 笔`,
          sub: data.settlement.count === 0 ? '结算数据还没有承接过来' : '已承接',
          ok: data.settlement.count > 0,
        },
      ]
    : [];

  return (
    <div className="ot-page">
      <ProtoPage
        eyebrow="订单查询"
        title="订单主线穿透"
        hint={
          <>
            输入订单号后点「查询」，一次看全 订单 → 生产 → 发货 → 结算。四环数字按该订单号在当前业务记录里关联汇总，缺哪一环会在下图标出。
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
            placeholder="请输入订单号"
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        <span className="ot-page__hint">例如：输入一张销售订单的订单号</span>
      </form>

      {!data && !error && !loading ? <p className="ot-empty-hint">输入订单号后点「查询」，一次看全 订单 → 生产 → 发货 → 结算。</p> : null}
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
                    <em className="ot-warn">客户信息待补</em>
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
            lead="某一环为 0 或暂无记录，说明这一环还没发生或未关联；先看断在哪一环，再回到对应页面核对。"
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
            <a href="#/page/purchase-order">← 上一环节：采购单发布与催交</a>
            <a href="#/page/sales-orders">订单与批次交付</a>
            <a href="#/page/planning">冻结仿真与排程发布 →</a>
          </section>

          </ProtoSection>

          {data.notes?.length ? (
            <ProtoSection title="口径与问题提示" bleed={false} meta={`${data.notes.length} 条`}>
              <ul className="ot-notes">
                {data.notes.map((x) => (
                  <li key={x}>{bizNote(x)}</li>
                ))}
              </ul>
            </ProtoSection>
          ) : null}
        </>
      ) : null}

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>各环数字按订单号在当前业务记录里直接关联汇总。</strong> 订单一环取订单行，生产取同号工单，发货取回指本单订单行的明细分装。某一环为 0 不代表业务没做，可能是这单还没关联到该环节；先核对业务单据是否齐全，不直接改数字。
          </p>
          <p>
            <strong>「客户信息待补」要单独处理。</strong> 历史导入的订单可能尚未绑定真实客户，发货、开票、收款前需要先补齐客户。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
};
