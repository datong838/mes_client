import React, { useEffect, useState } from 'react';

/**
 * 订单交付族合并页（B101 · 客户与需求域方案 §4，G-WH-1 LedgerWorkspace 样板）
 *
 * 背景：订单分批排产 / 订单交付结果 / 改单影响预览 / 订单链路走查 四页此前各占一条
 * #/order/ 路由，页内「跨页页签」点一下就是整页跳转（主链随之换装配、页面状态丢），
 * 且每页自带一套「订单承诺链」自写 5 步小链，与顶部主链路重复且互不一致（156 页签病灶最大族）。
 *
 * 方案（方向 A，同仓储账表合并）：
 *   · 四段合并为一页，页内按业务序排 4 段：订单分批排产 → 订单交付结果 → 改单影响预览 → 订单链路走查；
 *   · 点分段只切本页内容（setState），不改路由、不跳页，顶部主链保持锚「需求」链不变；
 *   · 旧路由（#/order/outcome 等）仍各自保留并渲染本合并页，按路由决定初始分段；
 *   · 各分段内容沿用原页面组件，撤掉旧跨页页签与自写「订单承诺链」小链
 *     （前后关系交给顶部主链路承载，页内不再画第二套链）；
 *   · 评审浏览路线（review-order-walkthrough）是评审门户族页，页型不同，不并入本族。
 */

export interface DeliverySegment {
  /** 旧路由（也是分段键） */
  path: string;
  /** 分段显示名（以路由注册名为准） */
  label: string;
  /** 一句话说明（原页面口径，不新增业务结论） */
  note: string;
}

export const DELIVERY_SEGMENTS: readonly DeliverySegment[] = [
  { path: '/order/batch-planning', label: '订单分批排产', note: '按交期与数量预览订单分批安排' },
  { path: '/order/outcome', label: '订单交付结果', note: '交付状态按发货数推导，客户名仅代号' },
  { path: '/order/change-preview', label: '改单影响预览', note: '改单前后数量与交期影响对照' },
  { path: '/order/link-audit', label: '订单链路走查', note: '从需求到交付的链路逐环核对' },
] as const;

const SEG_MARKS = ['①', '②', '③', '④'];

export function deliveryIndexOf(route: string): number {
  return DELIVERY_SEGMENTS.findIndex((segment) =>
    segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface OrderDeliveryWorkspaceProps {
  /** 路由决定的初始分段（旧路由 path） */
  initial: string;
  /** 各分段内容（由路由层注入原页面组件装配，保持本组件零页面依赖） */
  panels: Record<string, React.ReactNode>;
}

export function OrderDeliveryWorkspace({ initial, panels }: OrderDeliveryWorkspaceProps): React.ReactElement {
  const startIdx = deliveryIndexOf(initial) >= 0 ? deliveryIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: DELIVERY_SEGMENTS[startIdx].path,
  });
  // 路由切换（如从别页链接跳到另一条旧路由）时回到该路由对应分段；分段切换只改 state 不改路由。
  if (state.route !== initial) {
    const nextIdx = deliveryIndexOf(initial) >= 0 ? deliveryIndexOf(initial) : 0;
    setState({ route: initial, active: DELIVERY_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : DELIVERY_SEGMENTS[startIdx].path;
  const activeIdx = deliveryIndexOf(active);
  const prevSeg = activeIdx > 0 ? DELIVERY_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < DELIVERY_SEGMENTS.length - 1 ? DELIVERY_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace order-delivery-workspace" data-testid="order-delivery-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="订单交付分段">
        {DELIVERY_SEGMENTS.map((seg, index) => (
          <button
            key={seg.path}
            type="button"
            role="tab"
            aria-selected={active === seg.path}
            onClick={() => setState({ route: initial, active: seg.path })}
          >
            <strong>{SEG_MARKS[index] ?? `${index + 1}`} {seg.label}</strong>
            <small>{seg.note}</small>
          </button>
        ))}
      </div>
      <p className="ledger-step-note">
        {prevSeg ? `上一段「${prevSeg.label}」` : '本链起点'}
        {nextSeg ? `；完成后到「${nextSeg.label}」` : '；本链已到末段'}
        。前后关系看顶部主链路（需求 · 报价与订单承诺锚），本页不另画业务链。
      </p>
      <div role="tabpanel" aria-label="订单交付内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default OrderDeliveryWorkspace;
