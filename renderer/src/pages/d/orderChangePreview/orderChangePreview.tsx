import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.orderChangePreview —— 改单影响预览
 *
 * 业务位置：客户与订单链路的**变更前关口**。
 *   业务上「改单」指改交期、改数量、改产品；改之前必须先知道这张单走到哪儿了：
 *   已下推生产没有？已发多少？结算过没有？——这些决定能不能改、怎么改。
 *
 * 2026-12-04 重定（原实现接的是不存在的接口）：
 *   原页面读 `/api/tnet/orders/{id}/change-requests/{crId}`，该路由在服务端不存在（实测 404）；
 *   而且老库**没有任何订单变更单表**（全库 legacy.* 里没有 change/alter/modify 类表）。
 *   所以"变更记录查询"在这套数据里没有承接对象，硬做只能编数据。
 *
 *   本页改做「改单影响预览」：不查变更记录，而是查这张单的下游牵连，给出"改得动/改不动"的判断。
 *   数据来自 `page/orderTrace`（订单→生产→发货→结算的真实外键聚合），不新增、不伪造字段。
 *
 * 有意不做的事：
 *   · 不做"提交变更申请"按钮——老库没有变更单实体、服务端没有写通道，做了就是假按钮。
 *   · 不推算"改完之后会怎样"——那需要排产模拟，当前能力不支持，不编。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface OrderTraceOrder {
  orderNo: string;
  orderedOn: string;
  dueOn: string;
  status: string;
  customerCode: string;
  customerName: string;
  customerMissing: boolean;
}

export interface OrderTracePayload {
  orderNo: string;
  order: OrderTraceOrder;
  lines: { count: number; qty: number; priced: number };
  production: { orders: number; operations: number; plannedQty: number };
  delivery: { deliveries: number; lines: number; weightKg: number };
  settlement: { count: number };
  notes?: string[];
}

export interface TraceApi {
  load(orderNo: string): Promise<OrderTracePayload>;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

/** 改单限制级别：越往后越动不了 */
export type ChangeVerdict = 'free' | 'careful' | 'restricted';

export interface ChangeImpact {
  qtyEditable: boolean;
  dueEditable: boolean;
  verdict: ChangeVerdict;
  reasons: string[];
  affected: Array<{ name: string; detail: string; count: number }>;
}

/**
 * 由下游事实推出改单影响。规则来自业务常识，不是猜：
 *   已发货 → 已发出去的量减不回来，数量只能往上加；
 *   有生产工单 → 改交期要同步调工单排产；
 *   已结算 → 金额已锁，不能改。
 */
export function computeChangeImpact(trace: OrderTracePayload): ChangeImpact {
  const reasons: string[] = [];
  const affected: ChangeImpact['affected'] = [];

  const hasProd = trace.production.orders > 0;
  const hasShip = trace.delivery.deliveries > 0;
  const hasSettled = trace.settlement.count > 0;

  if (hasProd) {
    affected.push({
      name: '生产工单',
      detail: `${trace.production.operations} 道作业，计划 ${trace.production.plannedQty}；改交期需同步调整排产`,
      count: trace.production.orders,
    });
  }
  if (hasShip) {
    affected.push({
      name: '发货记录',
      detail: `${trace.delivery.lines} 行明细、计重 ${trace.delivery.weightKg} kg；已发出部分无法回退`,
      count: trace.delivery.deliveries,
    });
  }
  if (hasSettled) {
    affected.push({
      name: '结算记录',
      detail: `${trace.settlement.count} 笔已结算；金额已锁定`,
      count: trace.settlement.count,
    });
  }

  if (hasSettled) {
    reasons.push('已产生结算记录，金额已锁定，改数量或单价会造成账实不符。');
  }
  if (hasShip) {
    reasons.push('已有发货明细，已发出的数量只能加不能减；要减得走退货，不是改单能解决的。');
  }
  if (hasProd) {
    reasons.push('已下推生产工单，改交期会让在制工单的排产与交期脱节，需要同步改工单。');
  }
  if (!hasProd && !hasShip && !hasSettled) {
    reasons.push('没有任何下游记录（无工单、无发货、无结算），改单只影响订单本身。');
  }

  const qtyEditable = !hasShip && !hasSettled;
  const dueEditable = !hasSettled;
  const verdict: ChangeVerdict = hasSettled ? 'restricted' : hasShip || hasProd ? 'careful' : 'free';

  return { qtyEditable, dueEditable, verdict, reasons, affected };
}

export function verdictLabel(v: ChangeVerdict): string {
  if (v === 'free') return '可自由修改';
  if (v === 'careful') return '可改，需同步下游';
  return '基本不可改';
}

export function verdictTone(v: ChangeVerdict): 'ok' | 'warn' | 'plain' {
  if (v === 'free') return 'ok';
  if (v === 'careful') return 'warn';
  return 'plain';
}

/** 订单号：老库是 10 位数字（如 2026110831），允许带字母/短横的历史单号 */
export function validateOrderNo(value: string): string | null {
  const v = value.trim();
  if (!v) return '订单号不能为空';
  if (!/^[A-Za-z0-9-]{4,32}$/.test(v)) return '订单号格式不合法';
  return null;
}

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

/** 校验 orderTrace 响应形状；含错误码或缺 stage 字段一律抛可读错误。 */
export function assertTracePayload(body: unknown): OrderTracePayload {
  const b = (body ?? {}) as Record<string, unknown>;
  const isObj = (v: unknown): boolean => typeof v === 'object' && v !== null && !Array.isArray(v);
  const shapeOk =
    isObj(b.order) && isObj(b.lines) && isObj(b.production) && isObj(b.delivery) && isObj(b.settlement);
  if (!shapeOk) {
    const code = typeof b.code === 'string' ? b.code : 'BAD_RESPONSE';
    const msg = typeof b.message === 'string' ? b.message : '订单穿透接口返回结构异常';
    throw new Error(`${msg}（${code}）`);
  }
  return body as OrderTracePayload;
}

export function createHttpTraceApi(baseUrl = ''): TraceApi {
  return {
    async load(orderNo: string) {
      const res = await fetch(
        `${baseUrl.replace(/\/$/, '')}/api/tnet/page/orderTrace?orderNo=${encodeURIComponent(orderNo)}`,
        { headers: { Accept: 'application/json' } },
      );
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        throw new Error(String(body.message ?? `HTTP ${res.status}`));
      }
      // 2026-12-04：后端曾把 pageFail 当返回值（HTTP 200 + {code}），前端只判 res.ok
      // 就把错误体当 TracePayload，读 trace.production.orders 直接 TypeError。
      // 这里校验形状，任何非预期响应都转成可读错误而不是崩页。
      return assertTracePayload(body);
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface OrderChangePreviewPageProps {
  api?: TraceApi;
  initialOrderNo?: string;
}

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function OrderChangePreviewPage(props: OrderChangePreviewPageProps): React.ReactElement {
  const api = useMemo<TraceApi>(() => props.api ?? createHttpTraceApi(''), [props.api]);

  const [input, setInput] = useState(props.initialOrderNo ?? '');
  const [trace, setTrace] = useState<OrderTracePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (orderNo: string): Promise<void> => {
      const invalid = validateOrderNo(orderNo);
      if (invalid) {
        setError(invalid);
        setTrace(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await api.load(orderNo.trim());
        setTrace(res);
      } catch (err) {
        setTrace(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  // 带初始单号进来时直接查一次，不让用户再点一遍
  useEffect(() => {
    if (props.initialOrderNo) void load(props.initialOrderNo);
    // 只在初始单号变化时触发；load 稳定
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.initialOrderNo]);

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void load(input);
  };

  const impact = trace ? computeChangeImpact(trace) : null;

  return (
    <div className="order-change-preview">
      <ProtoPage
        eyebrow="SO-07 / 订单变更与生命周期"
        title="改单影响预览"
        hint={
          <>
            改单之前先看这张单走到哪儿了：有没有下推生产、发了多少、结算没有。
            现有数据没有订单变更单实体，所以这里不列历史变更记录，只算改单会牵连什么。
          </>
        }
        tabs={[
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '订单分批排产', path: '/order/batch-planning' },
          { label: '订单链路走查', path: '/order/link-audit' },
          { label: '改单影响预览（本步骤）', path: '/order/change-preview', current: true },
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
        <ProtoSection title="改单前先查这张单" bleed={false} meta="只读预览">
      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="ocp-no">订单号</label>
        <input
          id="ocp-no"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="例如 2026110831"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查看影响'}
        </button>
      </form>
        </ProtoSection>

      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}

      {!trace && !loading && !error && (
        <p className="subtle">输入订单号，查看改单会牵连哪些下游记录。</p>
      )}

      {trace && impact && (
        <>
          <div className="status-line">
            <span>
              <i className="dot blue" />
              {trace.order.orderNo} · {trace.order.customerName || trace.order.customerCode || '（无客户）'}
            </span>
            <span>
              <i className="dot" />
              订货 {n(trace.lines.qty).toFixed(2)}（{n(trace.lines.count)} 行）
            </span>
            <span>
              <i className="dot" />
              交期 {trace.order.dueOn || '—'}
            </span>
            <span>
              <i
                className={`dot ${
                  verdictTone(impact.verdict) === 'ok'
                    ? 'green'
                    : impact.verdict === 'careful'
                      ? 'amber'
                      : ''
                }`}
              />
              结论：{verdictLabel(impact.verdict)}
            </span>
          </div>

          <ProtoSection title="改单结论" bleed={false} meta="数量 / 交期">
            <div className="table-scroll"><table>
              <thead>
                <tr>
                  <th>可改什么</th>
                  <th>能不能改</th>
                  <th>依据</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>数量</td>
                  <td>{impact.qtyEditable ? '可改' : '受限'}</td>
                  <td>
                    {impact.qtyEditable
                      ? '尚未发货、未结算，订货数量可直接调整。'
                      : '已发货或已结算，已发生的数量不能靠改单回退。'}
                  </td>
                </tr>
                <tr>
                  <td>交期</td>
                  <td>{impact.dueEditable ? '可改' : '受限'}</td>
                  <td>
                    {impact.dueEditable
                      ? '未结算，交期可调整（有工单时需同步排产）。'
                      : '已结算，交期改动会影响已确认的账期。'}
                  </td>
                </tr>
              </tbody>
            </table></div>
            {impact.reasons.map((r) => (
              <div className="notice" key={r}>
                {r}
              </div>
            ))}
          </ProtoSection>

          <ProtoSection
            title="牵连的下游记录"
            meta="工程 / 计划 / 库存 / 结算"
            lead={
              <>
                核心是「<strong>逐域影响与实际处置</strong>」：改一个交期或规格，
                会影响工程（要不要改版）、计划（要不要重排）、库存（料够不够）、结算（价格要不要调）。
                每行写清「影响了什么、实际怎么处置」——不能全填「无影响」，那说明这页没真用。
              </>
            }
            aside={
              <>
                <small>下一步</small>
                <strong>让影响落到下一责任</strong>
                <p>本页只做影响判断，不提供提交变更：现有数据没有变更单实体，服务端也没有写通道。</p>
                <a className="button" href="#/order/link-audit">查看订单链路</a>
              </>
            }
          >
            {impact.affected.length === 0 ? (
              <p className="subtle">这张单还没有任何下游记录，改动不会牵连其他单据。</p>
            ) : (
              <div className="table-scroll"><table>
                <thead>
                  <tr>
                    <th>环节</th>
                    <th className="number">数量</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  {impact.affected.map((a) => (
                    <tr key={a.name}>
                      <td>{a.name}</td>
                      <td className="number">{a.count}</td>
                      <td>{a.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </ProtoSection>

          <ProtoSection title="订单当前事实" bleed={false}>
            <div className="table-scroll"><table>
              <thead>
                <tr>
                  <th>环节</th>
                  <th>实际数量</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>订单行</td>
                  <td>
                    {n(trace.lines.count)} 行 · 订货 {n(trace.lines.qty).toFixed(2)} · 有价行{' '}
                    {n(trace.lines.priced)}
                  </td>
                </tr>
                <tr>
                  <td>生产</td>
                  <td>
                    {n(trace.production.orders)} 张工单 · {n(trace.production.operations)} 道作业 · 计划{' '}
                    {n(trace.production.plannedQty).toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td>发货</td>
                  <td>
                    {n(trace.delivery.deliveries)} 张发货单 · {n(trace.delivery.lines)} 行 · 计重{' '}
                    {n(trace.delivery.weightKg).toFixed(2)} kg
                  </td>
                </tr>
                <tr>
                  <td>结算</td>
                  <td>
                    {n(trace.settlement.count)} 笔
                    {n(trace.settlement.count) === 0 && '（现有系统结算未承接）'}
                  </td>
                </tr>
              </tbody>
            </table></div>
            {trace.notes?.length ? (
              <ul className="subtle">
                {trace.notes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : null}
          </ProtoSection>

          <p className="subtle">
            本页只做影响判断，不提供“提交变更”——现有数据没有变更单实体，服务端也没有对应写通道。
          </p>
        </>
      )}
      </ProtoPage>
    </div>
  );
}

export default OrderChangePreviewPage;
