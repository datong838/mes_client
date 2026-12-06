// @ts-nocheck — 视觉稿通用件移植（八十六节）
// 单据冻结的共享状态：冻结是「跨页面生效」的事，不能只存在于冻结页自己的 useState 里。
// 为什么放在 durable 层：冻结是"已经发生、要跨页生效"的业务状态（刷新后仍在），
// 不属于某一屏的筛选/选中，所以不进 useWorkspaceState。
// 口径（决策 C）：只在未结账期间可设；期间一结账，全部失效且不可单独解冻。
import {useDurableState} from './durableState';

const KEY = 'period.freeze.v1';
export const OPEN_PERIOD = '2026-11';
export const CLOSED_PERIOD = '2026-10';

export const FREEZE_TYPES = [
  {code: 'SUB_OUT', name: '委外出库', scope: '外协发出', risk: '影响在外量与委外成本'},
  {code: 'SUB_IN', name: '委外入库', scope: '外协收回', risk: '影响在外结算'},
  {code: 'SALES', name: '销售发货', scope: '成品出库', risk: '影响未交量与收入确认'},
  {code: 'AUX_PICK', name: '辅料领用', scope: '车间领用', risk: '影响当期材料消耗'},
  {code: 'AUX_IN', name: '辅料采购入库', scope: '采购收货', risk: '影响应付暂估'},
  {code: 'TRIP', name: '派车单', scope: '运输调度', risk: '影响运费归集'},
  {code: 'RECEIPT', name: '收款核销', scope: '应收核销', risk: '影响账龄与对账'},
  {code: 'PAYMENT', name: '付款申请', scope: '应付付款', risk: '影响资金计划'},
];

// 默认只冻「辅料领用」：演示里有一条冻结记录可看，但不拿销售发货当默认——
// 销售发货被冻住会让整条交付链看起来"坏了"，容易被误当成 bug。
export const initialFreeze = {AUX_PICK: {period: OPEN_PERIOD, by: '成本会计 吴桐', at: '11 月 19 日 17:40'}};

// 供冻结页读写；供被冻结的业务页只读判断。
export function useFreezeMap() {
  return useDurableState(KEY, initialFreeze);
}

// 业务页用这个：返回 {frozen, entry}；期间已结账或条目属于别的期间时不算冻结。
export function useDocFrozen(code, period = OPEN_PERIOD) {
  const [map] = useFreezeMap();
  const entry = map?.[code];
  const frozen = !!entry && entry.period === period;
  return {frozen, entry: frozen ? entry : null};
}

// 文案统一：禁用按钮的 title 与页面提示用同一句，避免三处说法不一致。
export const frozenText = (name, entry) => entry
  ? `${name}已于 ${entry.at} 由 ${entry.by} 冻结（${entry.period}，结账后自动失效）`
  : '';
