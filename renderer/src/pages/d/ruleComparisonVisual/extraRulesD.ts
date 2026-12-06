// @ts-nocheck — 视觉稿移植（九十六节）
// 以下内容均为虚构的本地视觉评审样例。
export const extraRulesD = {
  approvalDelegation: {name:'审批分权代理', before:'代理审阅按指定日期结束', draft:'拟增加到期前一天的提醒', note:'对照：由系统管理员核对代理时间。'},
  engineeringSpec: {name:'工程必需内容及客户确认', before:'提交前核对产品规格与图纸', draft:'拟增加客户确认记录核对', note:'对照：由工程和销售岗位查看资料。'},
  equivalence: {name:'等价与替代', before:'替代材料需填写替代原因', draft:'拟增加原材料与替代材料的对照说明', note:'对照：由工程岗位核对替代内容。'},
  exposureRisk: {name:'敞口与覆盖风险', before:'每周查看一次价格风险', draft:'拟增加周中复核提醒', note:'对照：由经营与财务岗位核对风险资料。'},
  knowledgeAI: {name:'知识与AI工具', before:'生成建议前查看引用资料', draft:'拟增加引用版本的显示', note:'对照：由文控岗位核对文章来源。'},
  moldLife: {name:'模具寿命保证', before:'达到 1 万次使用时提示检查', draft:'拟提前至 9,000 次提示检查', note:'对照：由模具管理员核对使用和维护记录。'},
};
