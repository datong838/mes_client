import React, { useEffect, useState } from 'react';
import { InventoryPage } from '../pages/d/inventory/inventory.js';
import { MaterialFlowPage } from '../pages/d/materialStats/materialStats.js';
import { ProductFlowBalancePage } from '../pages/d/productFlowBalance/productFlowBalance.js';
import {
  StocktakeVariancePage,
  createHttpStocktakeVarianceApi,
} from '../pages/d/stocktakeVariance/stocktakeVariance.js';
import { ShopMaterialPickDraftPage } from '../pages/h/shopMaterialPickDraft/shopMaterialPickDraft.js';
import { ShopMaterialUseLivePage } from '../pages/h/shopMaterialUse/shopMaterialUse.js';
import { LEDGER_SEGMENTS as SEGMENTS, ledgerIndexOf } from './chainNav/ledgerChainData.js';
import { setLedgerActive } from './chainNav/ledgerActiveStore.js';
import './ledgerWorkspace.css';

export { LEDGER_SEGMENTS } from './chainNav/ledgerChainData.js';
export type { LedgerSegment } from './chainNav/ledgerChainData.js';

/**
 * 仓储账表合并页（G-WH-1 方向 A，用户 2026-12-20 拍板）
 *
 * 背景：材料入库台账 / 物料收发统计 / 物料收发平衡 / 现场领料与材料出库 / 现场用料 / 盘点差异
 * 六本账表此前各占一条路由，页内「账表页签」点一下就是跨页跳转（主链随之换装配，页面状态丢）。
 * 方向 A：六本账表合并为一页，页内按库存链顺序排成 6 段；
 *   · 点分段只切本页内容（setState），不改路由、不跳页，顶部主链路保持进入时的锚点不变；
 *   · 旧路由（/stock/receipts 等）仍各自保留并渲染本合并页，按路由决定初始分段，收藏/外链/侧栏入口照旧可用；
 *   · 各分段内容（页头、统计、明细、口径说明）沿用原页面组件，只把旧跨页页签与自写「库存链」小链撤掉，
 *     避免同一主链节点下出现多套互不一致的页内导航；
 *   · 主链路面板（顶部业务链定位）不动，仍由 AppShell 按路由装配。
 */
const SEG_MARKS = ['①', '②', '③', '④', '⑤', '⑥'];

export interface LedgerWorkspaceProps {
  /** 路由决定的初始分段（旧路由 path） */
  initial: string;
}

export function LedgerWorkspace({ initial }: LedgerWorkspaceProps): React.ReactElement {
  const start = ledgerIndexOf(initial) >= 0 ? initial : SEGMENTS[0].path;
  const [state, setState] = useState<{ route: string; active: string }>({ route: initial, active: start });
  // 路由切换（如从别页链接跳到另一本账表路由）时回到该路由对应分段；分段切换只改 state 不改路由。
  if (state.route !== initial) {
    setState({ route: initial, active: start });
  }
  const active = state.route === initial ? state.active : start;
  // tab 不跳路由，但顶部主链三段式要跟着当前分段走（同一条库存账表链）。
  useEffect(() => { setLedgerActive(active); }, [active]);
  useEffect(() => () => setLedgerActive(null), []);
  const activeIdx = ledgerIndexOf(active);
  const prevSeg = activeIdx > 0 ? SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < SEGMENTS.length - 1 ? SEGMENTS[activeIdx + 1] : null;
  const entryNote = prevSeg
    ? `本页从左侧「库存账表」或上一段「${prevSeg.label}」进入`
    : '本页从左侧「库存账表」进入';
  const exitNote = nextSeg
    ? `完成后到「${nextSeg.label}」`
    : `本链已到末段，可回到「${SEGMENTS[0].label}」`;

  return (
    <div className="ledger-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs" role="tablist" aria-label="仓储账表分段">
        {SEGMENTS.map((seg, index) => (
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
      <p className="ledger-step-note">{entryNote}；{exitNote}。</p>
      <div role="tabpanel" aria-label="仓储账表内容">
        {active === '/stock/receipts' && <InventoryPage embedded />}
        {active === '/stock/material-flow' && <MaterialFlowPage embedded />}
        {active === '/stock/flow-balance' && <ProductFlowBalancePage embedded />}
        {active === '/more/shop-material-pick' && <ShopMaterialPickDraftPage embedded />}
        {active === '/more/shop-material-use' && <ShopMaterialUseLivePage embedded />}
        {active === '/more/stocktake-variance' && (
          <StocktakeVariancePage embedded api={createHttpStocktakeVarianceApi('')} />
        )}
      </div>
    </div>
  );
}

export default LedgerWorkspace;
