// @ts-nocheck — 视觉稿移植（九十八节）
// MES 助理提醒主题（F 波全铺版）：把散在各业务页的多主题规则抽成助理可唤起的提醒主题。
// points 全部取自对应域页面已有原句，仅做精简，不新编规则。
export const reminderThemes = {
  'temp-receive-not-inbound': {
    title: '暂收≠已入库',
    group: 'warehouse',
    anchor: '#warehouse-receiving-demo',
    points: [
      '暂收区物料未完成验收前不计入可用库存',
      '暂收期间保持待检状态，不转入可用库存',
      '暂收不等于已入库：物料仍在待检隔离，检验合格后另办正式入库',
    ],
  },
  'red-flush-keeps-original': {
    title: '红冲不删原票',
    group: 'finance',
    anchor: '#invoice-history-demo',
    points: [
      '红冲记录不代表原票已作废',
      '红冲办理后原票与红字票并列保留，原票标记已红冲、记录不覆盖',
      '红冲未办理前原票不作废',
    ],
  },
  'variance-pending-check': {
    title: '盘亏待核≠盘亏',
    group: 'warehouse',
    anchor: '#stocktake-variance-demo',
    points: [
      '来源未读全或结果待核时，差额只作待核，不按 0、第一条或 FIFO 结案',
      '差异只是实盘与账面的差额，尚不能据此认定为盘亏',
      '需核对库位、批次和计量单位，再确认差异原因',
    ],
  },
  'revision-not-void': {
    title: '修订≠原单作废',
    group: 'purchasing',
    anchor: '#purchase-revision-demo',
    points: [
      '本次修订只生成 v2 替代版本：v1 记录保留，原单不作废、不删除',
      '已到货批次仍按 v1 原价结算，不随本次修订改变',
      'v2 未确认前不得用于任何批次',
    ],
  },
  'measure-done-not-verified': {
    title: '措施完成≠独立验证',
    group: 'management',
    anchor: '#improvement-cases',
    points: [
      '申报完成只表示本岗已记录实际结果，不写原域状态，也不等于通过独立验证',
      '措施登记完成后，仍需由独立验证事项单独开展效果验证',
      '验证未开展时不算闭环，不能据此关闭改进事项',
    ],
  },
  'hedge-record-not-trade': {
    title: '套保记录≠真实交易',
    group: 'management',
    anchor: '#aluminium-exposure-demo',
    points: [
      '套保登记仅为台账口径，不表示已成交或已交割',
      '不产生付款与库存变动',
      '敞口与套保台账只反映记录口径，需另核真实交易凭证',
    ],
  },
  'clean-not-publish': {
    title: '清洁≠发布',
    group: 'document',
    anchor: '#report-output-review-demo',
    points: [
      '输出件完成清洁检查后仍需按流程发布',
      '预览通过不等于已发布',
      '发布与清洁分别办理，不互相代替',
    ],
  },
  'batch-not-split': {
    title: '分批≠拆单',
    group: 'sales',
    anchor: '#order-journey',
    points: [
      '同一张销售订单只按交付批次拆分，不拆成两张订单、不重新计价',
      '批次不改原订单数量与条款',
      '分批交付后仍有批次余量，仓储办理转库存，财务不确认未发生收入',
    ],
  },
  'delivered-not-paid': {
    title: '已交付≠已收款',
    group: 'sales',
    anchor: '#order-journey',
    points: [
      '交付只确认履约事实，不等于客户已付款',
      '到账需另核收款记录',
      '看板数字不等于财务收入，也不等于客户已签收',
    ],
  },
  'reschedule-not-reprice': {
    title: '改期≠改价',
    group: 'sales',
    anchor: '#quotation',
    points: [
      '交期变更不动单价',
      '未税与含税不可混算',
      '价格待定保留空白，不写成 0',
    ],
  },
  'reserve-not-lock': {
    title: '预约≠锁库存',
    group: 'warehouse',
    anchor: '#inventory-reservation-demo',
    points: [
      '预约只是计划占用：可用库存不会被预约扣减',
      '实际领料落账后才减少可用',
      '预约到期不自动转占用，需现场另核',
    ],
  },
  'draft-calc-not-publish': {
    title: '草算≠发布',
    group: 'people',
    anchor: '#payroll-sources-demo',
    points: [
      '来源核对完成后只是形成草算草稿',
      '草算还需独立复核才能发布',
      '发布后资金仍由财务单独核实支付',
    ],
  },
  'simulate-not-published': {
    title: '模拟≠已发布',
    group: 'document',
    anchor: '#rule-review-demo',
    points: [
      '规则仍是草稿时，模拟结果不代表现场已按此规则判定',
      '模拟里出现的数量差异提醒不代表已生效',
      '发布前需独立审核，模拟通过不代替批准',
    ],
  },
  'preview-not-pass': {
    title: '预览≠通过',
    group: 'management',
    anchor: '#improvement-verification-draft-demo',
    points: [
      '草稿预览只展示填写内容',
      '不代表验证通过，也不关闭改进事项',
      '填写不产生验证结论',
    ],
  },
  'plan-not-actual': {
    title: '计划≠实际收付',
    group: 'finance',
    anchor: '#fund-plan-compare-demo',
    points: [
      '资金计划的金额是预计收付',
      '对照未核对到账凭据时不视为已收款',
      '预测不等于到账，需以银行回单为准',
    ],
  },
};
