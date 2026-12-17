// settlementWriteGuard.ts —— 结算确认写入阻断（2026-12-12 F18）
//
// 真库实测：trade_settlement 0 行、settlement_allocation 0 行，且没有结算确认写入端点。
// 四个本地执行沙盘原来在内存里造 document / financialLine / priceSnapshot / principalEvent，
// 让"合成确认"看起来产出了财务单与回执。按 F13§4「无源整块空态」口径：
//   · 来源仍接 page/settlement-sources（真数照常读）；
//   · 执行路径一律显式阻断，不生成任何财务对象；
//   · makeEffect 一类的投影原码保留为设计参考，但**不执行**。
export const NO_SETTLEMENT_WRITE =
  '现有数据没有结算确认写入服务（trade_settlement / settlement_allocation 均 0 行），本页不生成财务单、金额行或回执。';

export function assertNoSettlementWrite(): never {
  throw new Error(NO_SETTLEMENT_WRITE);
}
