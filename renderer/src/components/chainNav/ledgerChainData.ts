/**
 * 仓储账表链（G-WH-1 方向 A 的单一数据源）
 *
 * 六本账表合并为一页后，页内分段与顶部主链的三段式必须指向同一组前后关系：
 * 收 → 统计 → 平衡 → 领料 → 用料 → 盘点。这里只登记顺序、名称与一句话说明，
 * 供 LedgerWorkspace（页内 tab）与 buildChainNavigation / ChainNavigationPanel（主链三段式）共用，
 * 避免两处再漂移。
 */
export interface LedgerSegment {
  /** 旧路由，也是合并页内分段的键 */
  path: string;
  /** 分段显示名（以路由注册名为准） */
  label: string;
  /** 一句话说明（本页已有的业务口径，不新增业务结论） */
  note: string;
}

export const LEDGER_SEGMENTS: readonly LedgerSegment[] = [
  { path: '/stock/receipts', label: '材料入库台账', note: '谁送的、进了哪个仓、多少量多少钱' },
  { path: '/stock/material-flow', label: '物料收发统计', note: '按物料汇总收入、发出与结存' },
  { path: '/stock/flow-balance', label: '物料收发平衡', note: '期初 + 入库 − 出库 = 期末' },
  { path: '/more/shop-material-pick', label: '现场领料与材料出库', note: '按预约领用并记载出库' },
  { path: '/more/shop-material-use', label: '现场用料', note: '车间实际耗用记到生产单' },
  { path: '/more/stocktake-variance', label: '盘点差异', note: '截点实盘、复盘与差异再分类' },
] as const;

export function ledgerIndexOf(route: string): number {
  // AppShell 给 BusinessChainNavigation 的 route 是页面级短名（pageRouteOf 取最后一段），
  // LedgerWorkspace 的 active 是完整 path；两种都要认，否则账表链在顶部 never 命中。
  return LEDGER_SEGMENTS.findIndex((segment) =>
    segment.path === route || segment.path.split('/').pop() === route
  );
}

/** 账表链三段式：前一本 → 当前本 → 后一本，与主链三段式同一结构。 */
export function ledgerTripletFor(index: number) {
  const prev = index > 0 ? LEDGER_SEGMENTS[index - 1] : null;
  const current = LEDGER_SEGMENTS[index] || LEDGER_SEGMENTS[0];
  const next = index >= 0 && index < LEDGER_SEGMENTS.length - 1 ? LEDGER_SEGMENTS[index + 1] : null;
  return {
    trigger: {
      title: prev ? `前序 · ${prev.label}` : '库存账表链 · 起点',
      detail: prev ? prev.note : LEDGER_SEGMENTS[0].note,
      boundary: prev ? prev.note : LEDGER_SEGMENTS[0].note,
    },
    action: {
      title: current.label,
      detail: current.note,
      boundary: current.note,
    },
    outcome: {
      title: next ? `下一环节 · ${next.label}` : '库存账表链 · 链末',
      detail: next ? next.note : current.note,
      boundary: next ? next.note : current.note,
    },
  };
}
