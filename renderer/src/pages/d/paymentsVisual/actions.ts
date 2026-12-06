// @ts-nocheck — 视觉稿移植（九十三节）
export const actions = [
  {
    "code": "payment.registerActual",
    "av": "AV458-6a45e8c56c534f98bc31",
    "group": "money",
    "coverage": "代表任务分支交互（第一段）",
    "remaining": "员工/工资真实对象、partial/unknown逐成功行、受准晚到补记、非USD未制作；无真实bank发送"
  },
  {
    "code": "payment.recordCorrection",
    "av": "AV458-dca981ddb31cf8eb8538",
    "group": "money",
    "coverage": "代表任务分支交互（第一段）",
    "remaining": "完整确认修订/独立新源验证及全部预算受控读取待接；不解除原支出用途"
  },
  {
    "code": "bill.endorse",
    "av": "AV458-08aebceba7a605ea50d7",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "复杂既有质押/多段历史后继资格与全部真实用途待接"
  },
  {
    "code": "bill.cancelEndorsement",
    "av": "AV458-439f45a2dc1276e86eeb",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "复杂原transition选择/部分可撤剩余/不相容后继的完整读源待接"
  },
  {
    "code": "bill.split",
    "av": "AV458-bc342d40aae81d5f2a31",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "只两子票换开代表；多子/已有占用完整处置与受控身份比较待接"
  },
  {
    "code": "bill.reconcileMaturity",
    "av": "AV458-2bc6da05921cd82d157b",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "观察原更正链/全部同源防重与多行异币/原款全用途服务待接"
  },
  {
    "code": "bill.reconcileMaturity",
    "av": "AV458-8cb5ff5c6fedee65535d",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "同CNY create/bind/零/拒付代表；多行异币与真实当前准入服务待接"
  },
  {
    "code": "bill.reception.createDraft",
    "av": "AV458-685ed647d12657efc908",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "三mode代表；完整issuer/source typed evidence真实读取与长键全反例待接"
  },
  {
    "code": "bill.reception.reviseDraft",
    "av": "AV458-0f18be8ede0fc71f5f14",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "本地正文修订失效旧批准；真实CAS/prepare dependency竞争待接"
  },
  {
    "code": "bill.reception.publishDraft",
    "av": "AV458-8e8359314839c8aa49ec",
    "group": "bills",
    "coverage": "代表分支交互（第二段票据）；非完整全部分支/真实许可",
    "remaining": "三mode结果分流；真实固定修订/approve/claim/conversion/并发待接"
  },
  {
    "code": "fundPlan.createDraft",
    "av": "AV458-8246b933907f3b1a8c1e",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "仅人工预测单行；其余四类真实源及多行编制待接"
  },
  {
    "code": "fundPlan.reviseDraft",
    "av": "AV458-2f6cf53a0c004d2b8c79",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "完整本例单行正文保存；复杂lineage split/merge/replacement待接"
  },
  {
    "code": "fundPlan.submit",
    "av": "AV458-5e16e2e466aca5de9518",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "固定本例正文/窗口；真实审批路由和跨版来历待接"
  },
  {
    "code": "fundPlan.approve",
    "av": "AV458-44f214bc796f22d83731",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "独立角色核对；真实自然人/IAM/批准绑定待接"
  },
  {
    "code": "fundPlan.publish",
    "av": "AV458-2118a19c86edbf4f48a2",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "显式current强父；复杂费用源再核与有旧匹配分支切换待接"
  },
  {
    "code": "fundPlan.forkRevision",
    "av": "AV458-9b205080ea24c3ef7f4c",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "仅旧版无匹配/关闭分支；有已用复杂来历阻断未冒实现"
  },
  {
    "code": "fundPlan.matchActual",
    "av": "AV458-2e4fa02b393343f46f49",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "仅单行/单一原匹配链/CNY；多payment跨plan完整预算服务待接"
  },
  {
    "code": "fundPlan.reverseMatch",
    "av": "AV458-25e1a3f6d8e12d73aab0",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "仅本例原匹配链净余；历史非current/费用再激活完整资格待接"
  },
  {
    "code": "fundPlan.close",
    "av": "AV458-a320028b7b770efa88cf",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "多原close事件单行净余；多行批量/正式期间/真实政策待接"
  },
  {
    "code": "fundPlan.reopenRemaining",
    "av": "AV458-ff5e40f82d1d436e1950",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "逐原close净余/截止合成绑定；多行竞争和真实独立批准/费用资格待接"
  },
  {
    "code": "fundPlan.withdrawSubmission",
    "av": "AV458-744094d8dc7bb9ca8033",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "未发布submitted原申请代表；真实权限/版本/回执待接"
  },
  {
    "code": "fundPlan.returnForRevision",
    "av": "AV458-ba08ceab9eee4da56c65",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "审核角色退回固定申请代表；真实审核路由待接"
  },
  {
    "code": "fundPlan.revokeUnpublishedApproval",
    "av": "AV458-2dabc31e2cca5ffe6f25",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "仅approved未发布；真实撤销证据/原绑定待接"
  },
  {
    "code": "fundPlan.cancelDraft",
    "av": "AV458-8a8e55785ba8f82084b8",
    "group": "plans",
    "coverage": "代表单行任务交互（第三段计划）；非全来源/全部复杂来历/真实许可",
    "remaining": "只draft取消/保旧current；其他实际受准取消分支待接"
  },
  {
    "code": "bankAccount.activateVerified",
    "av": "AV460-8f1b8ae58adc280848a7",
    "group": "accounts",
    "coverage": "代表子任务交互（第四段账户）；专用真实安全/六端许可未实现",
    "remaining": "仅当前独立核验受准摘要基线；真实独立批准/journal条件待接"
  },
  {
    "code": "bankAccount.close",
    "av": "AV460-19356e9f8a5ab4da7da1",
    "group": "accounts",
    "coverage": "代表子任务交互（第四段账户）；专用真实安全/六端许可未实现",
    "remaining": "独立外部关闭/完整零余额摘要基线；真实专用task/grant/summary不在普通页实现"
  },
  {
    "code": "bankAccount.createDraft",
    "av": "AV460-e8de5ab126162759b3ba",
    "group": "accounts",
    "coverage": "代表子任务交互（第四段账户）；专用真实安全/六端许可未实现",
    "remaining": "专用20技术收件/clean/指纹生成不在普通页实现，仅读安全摘要"
  },
  {
    "code": "bankAccount.resume",
    "av": "AV460-77a8e4b4f28f9da0403f",
    "group": "accounts",
    "coverage": "代表子任务交互（第四段账户）；专用真实安全/六端许可未实现",
    "remaining": "仅suspended有据恢复，不可closed；真实重新核验与风险依赖待接"
  },
  {
    "code": "bankAccount.suspend",
    "av": "AV460-fe4d3dfe96c00a09a287",
    "group": "accounts",
    "coverage": "代表子任务交互（第四段账户）；专用真实安全/六端许可未实现",
    "remaining": "保在途/unknown语义；完整实际依赖和影响集合待接"
  },
  {
    "code": "cashAccount.create",
    "av": "AV460-9010731620946af6869d",
    "group": "accounts",
    "coverage": "代表子任务交互（第四段账户）；专用真实安全/六端许可未实现",
    "remaining": "真零/3500获准期初代表；真实一次claim/全盘点/受领控制待接"
  },
  {
    "code": "cashAccount.transferCustody",
    "av": "AV460-df1fd09f0b0e5dde357f",
    "group": "accounts",
    "coverage": "代表子任务交互（第四段账户）；专用真实安全/六端许可未实现",
    "remaining": "只引用双方分别已存在确认及完整水位；不造本人确认API，真实vault CAS待接"
  }
];
