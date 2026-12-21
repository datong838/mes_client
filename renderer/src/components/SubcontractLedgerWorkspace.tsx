import React, { useState } from 'react';

/**
 * 委外族合并页「委外收发与回收」（F101 · 采购与供应域方案 §4.1，LedgerWorkspace 样板）
 *
 * 背景：委外加工跟进 / 委外加工回收 / 回收重量差异 / 辅料与在外保管 四页此前各占一条
 * 路由，页内「跨页页签」点一下就是整页跳转（主链随之换装配、页面状态丢），
 * 且每页自带一套 5 步「委外链」自写小链，与顶部主链路重复且互不一致。
 *
 * 方案（方向 A，同仓储账表 / 订单交付合并）：
 *   · 四段合并为一页，页内按业务序排 4 段：委外加工跟进 → 委外加工回收 → 回收重量差异 → 辅料与在外保管；
 *   · 点分段只切本页内容（setState），不改路由、不跳页，顶部主链保持锚「委外」链 BUY-03 不变；
 *   · 旧路由（/page/subcontract-journey 等）仍各自保留并渲染本合并页，按路由决定初始分段；
 *   · 各分段内容沿用原页面组件（embedded 形式：撤掉旧跨页页签与自写委外链），
 *     前后关系交给顶部主链路承载，页内不再画第二套链。
 */
export interface SubcontractSegment {
  /** 旧路由（也是分段键） */
  path: string;
  /** 分段显示名（以路由注册名为准） */
  label: string;
  /** 一句话说明（原页面口径，不新增业务结论） */
  note: string;
}

export const SUBCONTRACT_SEGMENTS: readonly SubcontractSegment[] = [
  { path: '/page/subcontract-journey', label: '委外加工跟进', note: '发出单与回厂单按单号对账，进度按重量判定' },
  { path: '/page/subcontract-return', label: '委外加工回收', note: '分次回收按原分量与归属登记' },
  { path: '/page/subcontract-difference', label: '回收重量差异', note: '发出与回收重量差异逐条核对' },
  { path: '/page/subcontract-materials', label: '辅料与在外保管', note: '在外辅料按物料汇总，计入可用库存扣减' },
] as const;

const SEG_MARKS = ['①', '②', '③', '④'];

export function subcontractIndexOf(route: string): number {
  return SUBCONTRACT_SEGMENTS.findIndex((segment) =>
    segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface SubcontractLedgerWorkspaceProps {
  /** 路由决定的初始分段（旧路由 path） */
  initial: string;
  /** 各分段内容（由路由层注入原页面组件装配，保持本组件零页面依赖） */
  panels: Record<string, React.ReactNode>;
}

export function SubcontractLedgerWorkspace({ initial, panels }: SubcontractLedgerWorkspaceProps): React.ReactElement {
  const startIdx = subcontractIndexOf(initial) >= 0 ? subcontractIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: SUBCONTRACT_SEGMENTS[startIdx].path,
  });
  // 路由切换（如从别页链接跳到另一条旧路由）时回到该路由对应分段；分段切换只改 state 不改路由。
  if (state.route !== initial) {
    const nextIdx = subcontractIndexOf(initial) >= 0 ? subcontractIndexOf(initial) : 0;
    setState({ route: initial, active: SUBCONTRACT_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : SUBCONTRACT_SEGMENTS[startIdx].path;
  const activeIdx = subcontractIndexOf(active);
  const prevSeg = activeIdx > 0 ? SUBCONTRACT_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < SUBCONTRACT_SEGMENTS.length - 1 ? SUBCONTRACT_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace subcontract-ledger-workspace" data-testid="subcontract-ledger-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="委外收发分段">
        {SUBCONTRACT_SEGMENTS.map((seg, index) => (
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
        。前后关系看顶部主链路（委外 · 协议发出与分次回收锚 BUY-03），本页不另画业务链。
      </p>
      <div role="tabpanel" aria-label="委外收发内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default SubcontractLedgerWorkspace;
