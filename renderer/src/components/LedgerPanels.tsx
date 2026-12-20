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
import { LEDGER_SEGMENTS as SEGMENTS } from './chainNav/ledgerChainData.js';
import { setLedgerActive } from './chainNav/ledgerActiveStore.js';

/**
 * 账表内容（6 本账各自页面组件的装配）。
 *
 * 从 LedgerWorkspace 提出为共享组件（2026-12-20 用户拍板「④ 库存账 = 本节点账表」）：
 * 同一个 WH-02 节点下，「节点作业实操」在库存作业页（① 批次 ② 移位 ③ 领退 ④ 账），
 * 「记这个节点的账」就是这 6 本账。两处（账表合并页 / 库存作业页 ④ 段）共用同一装配，
 * 避免两处漂移。所有页面组件均以 embedded 形式渲染（不再自带旧跨页页签）。
 */
export function LedgerPanels({ active }: { active: string }): React.ReactElement {
  return (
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
  );
}

/**
 * 二级账表分段条（序号 + 名称 + 小字说明），点选只切内容不跳页。
 * 首个参数 ledgerTabsRef 供页面把条挂到自己的 tablist 语义下（可选）。
 */
export const SEG_MARKS = ['①', '②', '③', '④', '⑤', '⑥'];

export interface LedgerTabsProps {
  active: string;
  onSelect: (path: string) => void;
  /** aria-label，两处上下文不同 */
  label?: string;
}

export function LedgerTabs({ active, onSelect, label = '仓储账表分段' }: LedgerTabsProps): React.ReactElement {
  return (
    <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label={label}>
      {SEGMENTS.map((seg, index) => (
        <button
          key={seg.path}
          type="button"
          role="tab"
          aria-selected={active === seg.path}
          onClick={() => onSelect(seg.path)}
        >
          <strong>{SEG_MARKS[index] ?? `${index + 1}`} {seg.label}</strong>
          <small>{seg.note}</small>
        </button>
      ))}
    </div>
  );
}

/**
 * 库存作业页「④ 库存账」段：本节点的账（用户 2026-12-20 拍板）。
 *
 * 默认显示账面状态（IvRealSummary 的口径：余额账在建、流水可查），点「看 6 本账」
 * 展开二级账表条；选中某本账原地渲染该账内容，不跳页、路由不变；
 * 顶部主链三段式跟随当前账（ledgerActiveStore，与账表合并页同一机制）。
 */
export function LedgerAccountSection({ children }: { children?: React.ReactNode }): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  // 打开且选中某本账时同步给主链；收起时清空（回节点本体装配）。
  useEffect(() => {
    if (open && active) setLedgerActive(active);
    else setLedgerActive(null);
  }, [open, active]);
  useEffect(() => () => setLedgerActive(null), []);

  return (
    <section className="ledger-account" aria-label="本节点账表">
      {children}
      {!open ? (
        <p className="ledger-step-note">
          本节点的账：余额账在建，流水账可查。
          <button type="button" className="button" onClick={() => { setOpen(true); setActive(null); }}>
            查 6 本账（入库 / 统计 / 平衡 / 领料 / 用料 / 盘点）↓
          </button>
        </p>
      ) : (
        <>
          <p className="ledger-step-note">
            余额账：建设中（库存余额记录与流水见上方数据说明）。
            下面按库存链顺序排 6 本流水账，点选只切内容不跳页。
            <button type="button" className="button" onClick={() => { setOpen(false); setActive(null); }}>
              收起 ↑
            </button>
          </p>
          <LedgerTabs
            active={active ?? ''}
            onSelect={(p) => setActive(p)}
            label="本节点账表分段"
          />
          {active ? <LedgerPanels active={active} /> : (
            <p className="ledger-step-note">先点选上面任意一本账查看。</p>
          )}
        </>
      )}
    </section>
  );
}
