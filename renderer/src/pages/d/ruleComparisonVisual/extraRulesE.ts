// @ts-nocheck — 视觉稿移植（九十六节）
// 虚构的评审样例，不代表现行规则或已发布决定。
export const extraRulesE = {
  partitionCapacity: {
    name: '分区容量维护',
    before: '原料 A 区的参考容量为 100 托。',
    draft: '原料 A 区的参考容量调整为 120 托。',
    note: '样例：评审分区容量变化，实际容量需现场核对。',
  },
  route_required: {
    name: '路线工序必需参数',
    before: '时效工序记录温度。',
    draft: '时效工序记录温度和保温时间。',
    note: '样例：增加工序参数的填写提示。',
  },
  sharedAllocation: {
    name: '共享分摊',
    before: '一车间共享电费按生产数量分摊。',
    draft: '一车间共享电费按设备运行时间分摊。',
    note: '样例：比较费用分摊方式，未进行实际计算。',
  },
  accountSecurity: {
    name: '银行账户与受限原件安全政策',
    before: '银行账户资料由财务人员查看。',
    draft: '银行账户资料由指定财务人员查看，并记录查阅情况。',
    note: '样例：展示资料查看要求的调整，不改变实际权限。',
  },
  cashAccount: {
    name: '现金建账与保管责任政策',
    before: '现金收支由出纳登记并保管凭证。',
    draft: '现金收支由出纳登记，凭证交财务负责人定期核对。',
    note: '样例：展示现金登记与凭证核对的责任安排。',
  },
};
