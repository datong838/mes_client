// @ts-nocheck — 视觉稿移植（九十八节）
// 每个域旅程页「办完之后去哪」——一处映射，App 统一渲染（E5：组件共用，不逐页硬写）。
// 判断依据：17 条业务链 / 15 段主干。给的不是"相关页面"，而是"这张单接下来由谁接"。
// to 为空表示支撑域：它支撑全链，不产生下游单据。
export const journeyDownstream = {
  'order-journey': {
    to: '/page/inventory',
    name: '成品库存与交付',
    reason: '这里看「交了多少」，货要先进成品仓再发货；库存与发货单在那边核。',
  },
  'engineering-journey': {
    to: '/page/planning',
    name: '生产需求与排程',
    reason: '图纸与工艺发布后才谈排程——这里管「能不能做」，那边管「什么时候做」。',
  },
  'planning-journey': {
    to: '/page/reporting',
    name: '生产任务',
    reason: '排程发布后由班组接单执行——这里定顺序，那边报实际完成。',
  },
  'production-journey': {
    to: '/page/quality',
    name: '质量与处置',
    reason: '完工要检验、合格才放行——这里报数量，那边判合格。',
  },
  'quality-journey': {
    to: '/page/inventory',
    name: '物料与仓储',
    reason: '判定放行后才办理入库——这里定能不能用，那边定入多少。',
  },
  'quality-exception-journey': {
    to: '/page/reporting',
    name: '生产任务',
    reason: '返工或让步的结论要回到生产重排——这里定怎么处置，那边执行。',
  },
  'warehouse-journey': {
    to: '/page/sales-settlement',
    name: '销售结算与收款',
    reason: '发货签收后才谈结算——这里定发了多少，那边按实结算。',
  },
  'settlement-journey': {
    to: '/page/reports',
    name: '报表与经营',
    reason: '结账口径定完才进经营看板——这里出结算数，那边看整体。',
  },
  'purchase-journey': {
    to: '/page/quality',
    name: '来料质量与处置',
    reason: '到货先检验再入库——这里管到货，那边判合格。',
  },
  'subcontract-journey': {
    to: '/page/inventory',
    name: '物料与仓储',
    reason: '委外回收要入库核量——这里核回收数量，那边办入库。',
  },
  'tooling-journey': {
    to: '/page/reporting',
    name: '生产任务',
    reason: '模具交接与试模通过才能上机——这里管模具状态，那边管上机。',
  },
  'maintenance-journey': {
    to: '/page/reporting',
    name: '生产任务',
    reason: '维修完还要独立复验，通过才复产——这里管修好没，那边管开工。',
  },
  'equipment-fault-journey': {
    to: '/page/planning',
    name: '生产需求与排程',
    reason: '设备停机要改排程——这里报停机与恢复，那边重排受影响单。',
  },
  'energy-journey': {
    to: '/page/reports',
    name: '报表与经营',
    reason: '能耗读数进成本与经营口径——这里核表，那边算成本。',
  },
  'complaint-journey': {
    to: '/page/improvement-cases',
    name: '经营风险与改进',
    reason: '客诉要转成可跟踪的改进项——这里定原因，那边跟整改效果。',
  },
  'improvement-journey': {
    to: '/page/reports',
    name: '报表与经营',
    reason: '改进效果要回到经营指标才算闭环——这里验效果，那边看趋势。',
  },
  'correction-journey': {
    to: '/page/sales-settlement',
    name: '销售结算与收款',
    reason: '生产记录更正会改结算口径——这里改记录，那边要重算。',
  },
  'document-journey': {
    to: '',
    name: '',
    reason: '文件与知识支撑全部业务链，本身不产生下游单据；发布与当前读取在本域留档即可。',
  },
  'people-journey': {
    to: '',
    name: '',
    reason: '人员与资格是全链的准入前提，不形成下游单据；到岗与资格生效在本域留档即可。',
  },
};
