import React, { useState } from 'react';

/**
 * 采购族合并页「采购跟进与评审」（F102 · 采购与供应域方案 §4.2，LedgerWorkspace 样板）
 *
 * 背景：同物料多供应商比价 / 采购单评审 / 采购到货跟进 / 采购交期跟进 四页此前各占一条
 * /purchase/ 路由，页内「跨页页签」点一下就是整页跳转（主链随之换装配、页面状态丢），
 * 且每页自带一套 5 步「采购链」自写小链，与顶部主链路重复且互不一致。
 *
 * 方案（方向 A，同仓储账表 / 订单交付 / 委外族合并）：
 *   · 四段合并为一页，页内按业务序排 4 段：比价 → 评审 → 到货跟进 → 交期跟进；
 *   · 点分段只切本页内容（setState），不改路由、不跳页，顶部主链保持锚「采购」链 BUY-02 不变；
 *   · 旧路由（/purchase/order-review 等）仍各自保留并渲染本合并页，按路由决定初始分段；
 *   · 各分段内容沿用原页面组件（embedded 形式：撤掉旧跨页页签与自写采购链），
 *     前后关系交给顶部主链路承载，页内不再画第二套链。
 */
export interface PurchaseSegment {
  /** 旧路由（也是分段键） */
  path: string;
  /** 分段显示名（以路由注册名为准） */
  label: string;
  /** 一句话说明（原页面口径，不新增业务结论） */
  note: string;
}

export const PURCHASE_SEGMENTS: readonly PurchaseSegment[] = [
  { path: '/purchase/supplier-comparison', label: '同物料多供应商比价', note: '同物料多家报价按来源逐一对照' },
  { path: '/purchase/order-review', label: '采购单评审', note: '逐单看能否放行：金额、行单价、收货' },
  { path: '/purchase/journeys', label: '采购到货跟进', note: '按订单跟进到货与收货进度' },
  { path: '/purchase/delivery-followup', label: '采购交期跟进', note: '按供应商跟催交期与异常' },
] as const;

const SEG_MARKS = ['①', '②', '③', '④'];

export function purchaseIndexOf(route: string): number {
  return PURCHASE_SEGMENTS.findIndex((segment) =>
    segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface PurchaseFollowupWorkspaceProps {
  /** 路由决定的初始分段（旧路由 path） */
  initial: string;
  /** 各分段内容（由路由层注入原页面组件装配，保持本组件零页面依赖） */
  panels: Record<string, React.ReactNode>;
}

export function PurchaseFollowupWorkspace({ initial, panels }: PurchaseFollowupWorkspaceProps): React.ReactElement {
  const startIdx = purchaseIndexOf(initial) >= 0 ? purchaseIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: PURCHASE_SEGMENTS[startIdx].path,
  });
  // 路由切换（如从别页链接跳到另一条旧路由）时回到该路由对应分段；分段切换只改 state 不改路由。
  if (state.route !== initial) {
    const nextIdx = purchaseIndexOf(initial) >= 0 ? purchaseIndexOf(initial) : 0;
    setState({ route: initial, active: PURCHASE_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : PURCHASE_SEGMENTS[startIdx].path;
  const activeIdx = purchaseIndexOf(active);
  const prevSeg = activeIdx > 0 ? PURCHASE_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < PURCHASE_SEGMENTS.length - 1 ? PURCHASE_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace purchase-followup-workspace" data-testid="purchase-followup-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="采购跟进分段">
        {PURCHASE_SEGMENTS.map((seg, index) => (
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
        。前后关系看顶部主链路（采购 · 比价评审与到货跟进锚 BUY-02），本页不另画业务链。
      </p>
      <div role="tabpanel" aria-label="采购跟进内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default PurchaseFollowupWorkspace;
