// @ts-nocheck — 视觉稿移植（九十三节）
// Local evidence classification, not a production IAM/expense decision service.
export function sourceEligibility(source){
 if(source.kind!=='expense')return {kind:'eligible'};
 const e=source.originEvidence?.expense;
 if(!e)return {kind:'incomplete',code:'expenseEvidenceMissing',reason:'原费用身份与生命周期资料未采齐',next:'费用会计补原费用和当前控制'};
 if(e.expenseNature==='employee_reimbursement')return {kind:'not_applicable',code:'employeeExpenseTypedDebt',reason:'员工报销债务由费用typed转换产生，不走partner贸易结算',next:'FIN-07费用岗与员工债务原任务'};
 if(e.expenseNature==='internal_accrual')return {kind:'not_applicable',code:'internalAccrualNoTradeDebt',reason:'内部预提没有外部贸易债务，不造内部partner',next:'FIN-07内部预提与成本责任岗'};
 if(e.expenseNature!=='external_payable')return {kind:'incomplete',code:'expenseNatureUnknown',reason:'费用意图未核明',next:'费用会计核原冻结意图'};
 if(e.financialDocumentLink?.kind==='known'&&e.financialDocumentLink.id)return {kind:'blocked',code:'existingDebtAlreadyMaterialized',reason:'原费用已对应财务债务，禁止按全额再造第二债',next:'费用与结算责任岗核对原债及合法后续事项'};
 if(e.financialDocumentLink?.kind!=='known')return {kind:'incomplete',code:'expenseDebtLinkUnknown',reason:'原费用对应债务关系未读取，未知不能当无债务',next:'费用与结算会计按原费用/转换核对债务'};
 return {kind:'incomplete',code:'expenseSettlementProfileUnresolved',reason:'费用进入贸易结算的准确去重与适用profile尚未闭合',next:'费用会计补准确原来源及后续计费依据；不改原状态或清关联放行'};
}
