// @ts-nocheck — 视觉稿移植（九十六节）
// 以下为客户视觉评审的本地演示，并非已生效业务规则。
export const extraRulesC={
 costAllocation:{name:'成本分配',before:'制造费用按生产工时分配',draft:'制造费用按设备工时分配',note:'对照调整分配口径，需由成本岗位核对。'},
 countVariance:{name:'盘点差异',before:'盘点差异交仓库主管核对',draft:'盘点差异同时交仓库和财务岗位核对',note:'对照调整差异核对岗位。'},
 priceTax:{name:'价税汇率舍入',before:'对照金额保留两位小数',draft:'对照单价保留四位，金额保留两位小数',note:'对照展示单价和金额的显示精度。'},
 interestCommission:{name:'利息与提成',before:'对照提成按结算金额查看',draft:'对照提成按已核对金额查看',note:'对照调整提成参考范围，实际口径另行核对。'},
 wageSharing:{name:'工资计价分摊',before:'对照工时由主操作人员查看',draft:'对照工时按参与人员分别查看',note:'对照调整参与人员的工时展示。'},
 energyMeter:{name:'表计与能源分摊',before:'对照用电按车间查看',draft:'对照用电按设备和车间分别查看',note:'对照调整能源用量展示范围。'}
};
