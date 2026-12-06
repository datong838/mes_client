// @ts-nocheck — 视觉稿原样移植（七十六节）：类型放宽，行为以视觉稿为准
// 工作区职责摘要：逐节点办理说明取自本项目已登记的 56 个工作区职责正文，
// 结构与动作按原文摘录，边界沿用交接/分权/欠缺原文；不改写、不补写业务结论。
export const workspaceDutyBriefs={
 "SAL-01": {
  "name": "客户与需求池",
  "role": "ROLE-01;ROLE-02",
  "detail": "按客户范围、需求种类、待评审原因和交期筛选；客户身份跳受控详情；demand.createDraft;demand.reviseDraft;demand.importPreview 等",
  "boundary": "草稿→获授权需求→转单回执；转单剩余额度独立核对",
  "query": "demandRequest.list;demandRequest.detail"
 },
 "SAL-02": {
  "name": "报价编制与审价",
  "role": "ROLE-01;ROLE-03",
  "detail": "左侧草稿/发布版列表；中部多行价格分解；侧栏来源及批准；quote.createDraft;quote.reviseDraft;quote.publish 等",
  "boundary": "草稿编制与批准发布分责；接受、撤回、过期、取代分别呈现",
  "query": "quoteDraft.list;quoteDraft.detail;customerQuoteRevision.detail 等"
 },
 "SAL-03": {
  "name": "订单与批次交付",
  "role": "ROLE-01;ROLE-02",
  "detail": "订单头与行、规格固定版、商业条款、分批承诺、履约事实分面板；order.createDraft;order.reviseDraft;order.materializeDraft 等",
  "boundary": "存草稿不代表确认；确认与获批条款发布各有回执",
  "query": "salesOrder.list;salesOrder.detail;salesOrderLine.list 等"
 },
 "SAL-04": {
  "name": "变更影响与生命周期",
  "role": "ROLE-02;ROLE-03",
  "detail": "原承诺与申请并排；按工程/排程/库存/发运/结算列影响与接收责任；order.requestChange;order.applyApprovedChange;order.pause 等",
  "boundary": "申请→独立批准→实际应用；暂停、关闭、重开不混为单一状态",
  "query": "salesOrder.detail;salesOrderLine.list"
 },
 "SAL-05": {
  "name": "客户工程确认协同",
  "role": "ROLE-02;ROLE-04",
  "detail": "送审准确资料包→原回复→资格及内容核验→条件与适用目标；customerConfirmation.freezePackage;customerConfirmation.recordResponse;customerConfirmation.verifyResponse 等",
  "boundary": "外部主张、已核实事实和正式目标适用分开；撤销与不利信号可追溯",
  "query": "customerConfirmation.package.get;customerConfirmation.case.get;customerConfirmation.eligibility.explain 等"
 },
 "SAL-06": {
  "name": "履约风险与岗位交接",
  "role": "ROLE-02;ROLE-03;ROLE-16",
  "detail": "按承诺批次显示缺口、执行、质量限制、发运、结算及接收责任",
  "boundary": "仅查询、交接与跳转责任域；不设置一键完成所有业务按钮",
  "query": "salesOrder.detail;salesOrderLine.list"
 },
 "ENG-01": {
  "name": "产品规格与参数编制",
  "role": "ROLE-04",
  "detail": "产品身份、规格草稿、正式版、参数定义/单位、图纸差异；engineering.spec.createDraft;engineering.spec.reviseDraft",
  "boundary": "批准工程包后才正式生成；编制者不自批",
  "query": "productSpecRevision.list;productSpecRevision.detail"
 },
 "ENG-02": {
  "name": "路线BOM与整包审核发布",
  "role": "ROLE-04;ROLE-05",
  "detail": "路线图、组合工序、BOM树、用量来源、质量义务、报告和审批分栏；engineering.route.createDraft;engineering.route.reviseDraft;engineering.bom.createDraft 等",
  "boundary": "编制、校验、送审、独立审核、实际发布分离；整包映射不靠页数推完整",
  "query": "engineeringBundle.get;engineeringBundleValidation.get;engineeringBundleValidation.issues 等"
 },
 "ENG-03": {
  "name": "工程变更替代与适用范围",
  "role": "ROLE-04;ROLE-05",
  "detail": "新旧差异、当前在制引用、替代方向/用途/期限、切换申请和实际应用；engineering.previewChange;engineering.applyApprovedChange;engineering.publishEquivalence",
  "boundary": "新发布不自动切在制；替代不合并产品身份",
  "query": "productSpecRevision.detail;routeRevision.detail;engineeringBundleConversion.get"
 },
 "PLN-01": {
  "name": "需求齐套与生产来源",
  "role": "ROLE-06",
  "detail": "订单/备货来源分配、工程版、需求主量、材料缺口、发布审批；production.order.createDraft;production.order.reviseDraft;production.releaseOrder",
  "boundary": "计划编制；授权发布责任独立配置；订单/备货逐源守恒",
  "query": "productionOrder.list;productionOrder.detail"
 },
 "PLN-02": {
  "name": "冻结仿真与排程发布",
  "role": "ROLE-06;ROLE-07",
  "detail": "任务池、时间轴、资源材料约束、仿真得分、阻断与发布回执；schedule.freezeInputs;schedule.simulate;schedule.release",
  "boundary": "计划员编制仿真；生产主管按授权发布；仿真不占正式资源",
  "query": "scheduleRevision.list;scheduleRevision.detail;scheduleAssignment.list 等"
 },
 "PLN-03": {
  "name": "派工分解与资源材料承诺",
  "role": "ROLE-06;ROLE-08",
  "detail": "正式assignment、资源预约片、材料预留、实际开工条件、来源交接",
  "boundary": "派工是已发布结果；页面不另造无契约的重复派工动作",
  "query": "scheduleAssignment.list;scheduleAssignment.detail"
 },
 "PLN-04": {
  "name": "余量重排关闭与重开",
  "role": "ROLE-06;ROLE-07",
  "detail": "原已完成/关闭/移出/余量、新候选、新恢复意图与已用份额；schedule.captureActionState;schedule.change;schedule.closeRemaining 等",
  "boundary": "独立批准限定处理量；关闭不等完工；重开不复活原占用",
  "query": "scheduleAssignment.detail;scheduleRevision.detail"
 },
 "SHOP-01": {
  "name": "现场任务扫码与实际执行",
  "role": "ROLE-08;ROLE-09",
  "detail": "扫描对象、正式派工、有效工艺图纸、人员资格、实际阶段/占用和回执；production.startExecution;production.changeExecutionPhase;production.finishExecution",
  "boundary": "本人/授权代录；开始、阶段转换、结束、清物理占用分开",
  "query": "scheduleAssignment.detail;productSpecRevision.detail;routeStep.list"
 },
 "SHOP-02": {
  "name": "人工自动报工与纠正",
  "role": "ROLE-08;ROLE-09",
  "detail": "产出行、主副产角色、执行归属、完成折算、订单/备货去向、耗用及劳动；production.report.createDraft;production.report.reviseDraft;production.submitReport 等",
  "boundary": "操作工采集；班组复核；物理/劳动更正与输出计划发布另授；自动接口不作人工按钮",
  "query": "productionReport.list;productionReport.detail;productionReportLine.list 等"
 },
 "SHOP-03": {
  "name": "现场观察异常与班组交接",
  "role": "ROLE-07;ROLE-08",
  "detail": "实际认知/时刻、已有或未归属占用、停滞、物理发生待核和责任任务；resource.recordActualObservation;resource.clearActualHold",
  "boundary": "观察不等远程启停；清空需证据和适用政策，不能代库存退料",
  "query": "resourceTeamMembership.get"
 },
 "QLT-01": {
  "name": "质量标准方法与待检队列",
  "role": "ROLE-10;ROLE-11",
  "detail": "quality.plan.createDraft;quality.plan.reviseDraft;quality.publishDraftPlan 等",
  "boundary": "质量方法/标准维护和发布另授；检验员按任务选固定版，不自行放宽标准",
  "query": "qualityCriterion.list;inspection.list;inspection.detail 等"
 },
 "QLT-02": {
  "name": "采样尝试原值与复测选择",
  "role": "ROLE-10;ROLE-11",
  "detail": "quality.samplingCollection.record;quality.measurementAttempt.reserve;quality.measurementAttempt.recordStarted 等",
  "boundary": "采集人/实际检测人/报告人分别记录；独立复测选择批准；未知物理效果不重测",
  "query": "inspection.detail;qualityResult.list;qualityResult.detail"
 },
 "QLT-03": {
  "name": "不合格处置放行与免检额度",
  "role": "ROLE-11",
  "detail": "quality.nonconformance.createDraft;quality.nonconformance.reviseDraft;quality.registerNonconformance 等",
  "boundary": "质量负责人按用途/客户/额度独立放行；普通合格与免检权利分别核",
  "query": "qualityRelease.list;qualityRelease.detail;quality.exemptionBasis.detail 等"
 },
 "QLT-04": {
  "name": "客诉调查措施与效果验证",
  "role": "ROLE-10;ROLE-11",
  "detail": "quality.case.createDraft;quality.case.reviseDraft",
  "boundary": "质量牵头调查；销售对外答复、财务折让与工程变更各守权限",
  "query": "qualityCase.list;qualityCase.detail"
 },
 "MOLD-01": {
  "name": "模具身份试模验收与适配",
  "role": "ROLE-12",
  "detail": "mold.accept",
  "boundary": "管理员登记；技术/质量独立验收；费用读取另权",
  "query": "mold.list;mold.detail"
 },
 "MOLD-02": {
  "name": "借还位置与返修交接",
  "role": "ROLE-12",
  "detail": "mold.lend;mold.return",
  "boundary": "发出方/接收方分责；归还不等技术可用",
  "query": "mold.detail"
 },
 "MOLD-03": {
  "name": "使用寿命维护与受控复用",
  "role": "ROLE-12",
  "detail": "mold.recordUse;mold.retire;mold.restoreQualified",
  "boundary": "使用来源防重；报废/复验由独立授权；寿命预警不自动报废",
  "query": "mold.detail"
 },
 "BUY-01": {
  "name": "需求申请与询价比选",
  "role": "ROLE-13",
  "detail": "purchase.request.createDraft;purchase.request.reviseDraft;purchase.submitRequestDraft 等",
  "boundary": "采购录入/询价与数量商业批准分权；已买补手续不再采购",
  "query": "purchaseOrder.list"
 },
 "BUY-02": {
  "name": "采购单发布与催交",
  "role": "ROLE-13;ROLE-14",
  "detail": "purchase.order.createDraft;purchase.order.reviseDraft;purchase.releaseOrder",
  "boundary": "采购编制，主管限定批准与发布；收货权不附带采购价格权",
  "query": "purchaseOrder.list;purchaseOrder.detail;purchaseOrderLine.list 等"
 },
 "BUY-03": {
  "name": "委外协议发出直交与分次回收",
  "role": "ROLE-14;ROLE-15",
  "detail": "subcontract.order.createDraft;subcontract.order.reviseDraft;subcontract.releaseOrder 等",
  "boundary": "协调岗确认来源和责任，仓库执行实际收发，质量独立放行",
  "query": "subcontractOrder.list;subcontractOrder.detail;subcontractReceipt.list 等"
 },
 "BUY-04": {
  "name": "废铝换棒与委外差异结算交接",
  "role": "ROLE-13;ROLE-14",
  "detail": "subcontractOrder.detail;subcontractReceipt.list",
  "boundary": "供应链登记输入输出和责任；加工费/损耗批准另权",
  "query": "subcontractOrder.detail;subcontractReceipt.list"
 },
 "WH-01": {
  "name": "暂收实收与补来源补价",
  "role": "ROLE-15",
  "detail": "receipt.registerTemporary;receipt.confirmActual;receipt.registerUnplanned 等",
  "boundary": "仓管实际收货；采购/价格责任岗补来源补价；仓管不默认有该全部动作权",
  "query": "goodsReceipt.list;goodsReceipt.detail;goodsReceiptLine.list 等"
 },
 "WH-02": {
  "name": "批次库位维度预约领退与移位",
  "role": "ROLE-15",
  "detail": "inventory.moveLocation;inventory.reserveDimensions;inventory.releaseDimensionReservation 等",
  "boundary": "所有权/保管/质量/单位核对；维度核实不自动产生可用库存",
  "query": "inventoryBalance.list;inventoryBalance.detail;inventoryTxn.list 等"
 },
 "WH-03": {
  "name": "截点盘点发现复盘与差异",
  "role": "ROLE-15",
  "detail": "inventory.count.createDraft;inventory.count.reviseDraft;inventory.openCount 等",
  "boundary": "实盘、复盘、差异批准分责；账存与价值另审",
  "query": "stockCount.list;stockCount.detail;stockCountLine.list 等"
 },
 "WH-04": {
  "name": "发货通知拣配与实际出库",
  "role": "ROLE-16",
  "detail": "delivery.approveNotice;delivery.postShipment",
  "boundary": "通知批准与仓库实际发运分责；允许岗位由企业授予，不因同页自动全授",
  "query": "delivery.list;delivery.detail;deliveryLine.list 等"
 },
 "WH-05": {
  "name": "运输签收退回与费用交接",
  "role": "ROLE-16;ROLE-15",
  "detail": "return.approve;return.receiveIsolated;return.dispose",
  "boundary": "物流登记运输签收；退货批准/实收/质量处置另授；费用另审",
  "query": "delivery.detail;deliveryLine.list"
 },
 "FIN-01": {
  "name": "结算来源与价税确认",
  "role": "ROLE-17",
  "detail": "来源可结量/价单位/税币种/接受依据；固定商业条款而非市场价；settlement.confirmSources;settlement.bindAcceptanceProvenance;settlement.releaseAcceptanceAllocation",
  "boundary": "同发货/实收源完整归属；冲销和接受额度独立守恒",
  "query": "financialDocument.list;financialDocument.detail;financialDocumentLine.list"
 },
 "FIN-02": {
  "name": "发票账款与期间审核",
  "role": "ROLE-17;ROLE-19",
  "detail": "实票原件/未票额度、应收应付、账龄和期间的限制分别展示；invoice.registerIssued;invoice.recordVoid;period.close 等",
  "boundary": "开票不等收款；期间关闭/重开独立授权；完整账龄/税票读待补",
  "query": "financialDocument.detail;financialDocumentLine.list"
 },
 "FIN-03": {
  "name": "资金核销与双币对账",
  "role": "ROLE-17;ROLE-18",
  "detail": "实际支付与账款分量、原汇率/估值和未核余额；payment.allocate;payment.cancelAllocation",
  "boundary": "会计核销与出纳登记分责；撤销分配不删原支付",
  "query": "payment.detail;financialDocument.detail"
 },
 "FIN-04": {
  "name": "实际收付与承兑票据",
  "role": "ROLE-18",
  "detail": "真实银行/现金证据、账户、支付方向、票据责任链和到期状态；payment.registerActual;payment.recordCorrection;bill.endorse 等",
  "boundary": "登记不是网络付款指令；票据与资金计划完整读及账户维护G09",
  "query": "payment.list;payment.detail"
 },
 "FIN-05": {
  "name": "成本分配与来源纠正",
  "role": "ROLE-19",
  "detail": "材料/劳动/能源/委外/制造费用按固定来源与规则版；cost.calculateDraft;cost.publishApproved",
  "boundary": "草算不自动记总账；新成本不回写实物；业务费利息完整过程G10",
  "query": "costCalculation.list;costCalculation.detail;materialUseCostReallocation.get"
 },
 "FIN-06": {
  "name": "结账把关与受控恢复",
  "role": "ROLE-19",
  "detail": "按主体/期间/域核未结任务及封账报告，受控恢复限定范围；period.close;period.reopenApproved;correction.executeApproved",
  "boundary": "跨域拒写与在途队列重验；原“反记账”不得退化任意解锁；完整检查读G10",
  "query": "financialDocument.list;costCalculation.list"
 },
 "HR-01": {
  "name": "人员任职合同与资格",
  "role": "ROLE-20",
  "detail": "员工、账号、有效任职和合同分开；PII与作业身份分级；employee.assignEffective;employee.renewContract",
  "boundary": "离职保历史，账号权限另回收；资格/任职完整读及人员维护G11",
  "query": "employee.list;employee.detail"
 },
 "HR-02": {
  "name": "工资来源草算与差异",
  "role": "ROLE-20",
  "detail": "报工劳动/考勤来源、计价单位、权重和舍入差额逐来源解释；payroll.calculateDraft",
  "boundary": "不从JOIN倍增工资；缺来源阻断，不由AI补猜；岗位可见范围G11",
  "query": "payrollRun.list;payrollRun.detail;payrollSource.list 等"
 },
 "HR-03": {
  "name": "工资发布支付核实与申诉",
  "role": "ROLE-20",
  "detail": "独立批准发布版、实际资金分配、调整与本人受限查询；payroll.publishApproved;payroll.adjust;payroll.reconcilePayment",
  "boundary": "本人薪资不可自批；发布不是支付；申诉处理专用契约G11",
  "query": "payrollRun.detail;payrollLine.list;payrollAdjustment.list"
 },
 "EQ-01": {
  "name": "设备能力与预防维护",
  "role": "ROLE-21",
  "detail": "设备/产线层级、能力、日历、保养周期和状态；resource.publishCalendar;resource.publishCapacity",
  "boundary": "维修员不默认发布能力；维护提醒不伪已保养；设备台账完整读G12",
  "query": "maintenanceOrder.list"
 },
 "EQ-02": {
  "name": "报障派工维修与备件",
  "role": "ROLE-21",
  "detail": "故障实际时点、停机影响、责任维修、领退备件与过程证据；maintenance.createDraft;maintenance.reviseDraft;maintenance.registerDraft 等",
  "boundary": "报修人/派工主管/维修工分责；备件领退走库存真实命令",
  "query": "maintenanceOrder.list;maintenanceOrder.detail"
 },
 "EQ-03": {
  "name": "复验复机与资源影响",
  "role": "ROLE-21",
  "detail": "原维修完成、验收证据、可恢复范围、实际资源认知和计划影响；equipment.restoreAccepted",
  "boundary": "提交完成不自动复机；验收不远程启动设备，不解除产品质量锁",
  "query": "maintenanceOrder.detail"
 },
 "ENE-01": {
  "name": "表计绑定换表与读数",
  "role": "ROLE-22",
  "detail": "真实表计修订/倍率绑定窗、原累计读数、换表回卷和缺测；energy.registerMeterEvent;energy.confirmReading",
  "boundary": "负差不补0；estimated与measured分开；读数全历史及绑定维护G12",
  "query": "energyMeter.list;energyMeter.detail"
 },
 "ENE-02": {
  "name": "能源分摊异常与成本交接",
  "role": "ROLE-22",
  "detail": "确认用量、分摊基数/期间、总分表差异和剩余额；energy.allocateApproved",
  "boundary": "零基数阻断不强平均；差额显式处理；完整分摊读G12",
  "query": "energyMeter.detail;costCalculation.detail"
 },
 "DOC-01": {
  "name": "文件修订与独立审阅",
  "role": "ROLE-23",
  "detail": "固定原件、正文摘要、审阅意见、适用范围、取代与撤回；document.publishRevision",
  "boundary": "上传完成不等已批准；文件安全与孤儿治理、审批全流程G13",
  "query": "document.list;document.detail"
 },
 "DOC-02": {
  "name": "域岗位Wiki编制与失效",
  "role": "ROLE-23",
  "detail": "来源→抽取候选→人工接受→评审发布→阅读/失效，跨视图引用同版；wiki.ingestSource;wiki.acceptExtractedDraft;wiki.createDraft 等",
  "boundary": "知识可见不授业务动作，知识文字不发布规则；完整知识读G13",
  "query": "document.detail"
 },
 "DOC-03": {
  "name": "数据集模板与受控输出",
  "role": "ROLE-23",
  "detail": "固定数据集/模板版、粒度、asOf、列与下载授权；dataset.createDraft;dataset.reviseDraft;dataset.publish 等",
  "boundary": "发布模板不授数据权；打印未知先查作业；22族逐栏归U24",
  "query": "outputJob.get;outputArtifact.get"
 },
 "ADM-01": {
  "name": "账号与权限",
  "role": "ROLE-24",
  "detail": "账号/员工映射、动作范围字段状态、审批分权、有效窗和撤权；delegation.grantLimited;delegation.revoke",
  "boundary": "管理员不自授薪资资金权；角色维护/限时紧急访问合同G14",
  "query": "employee.detail"
 },
 "ADM-02": {
  "name": "配置与终端",
  "role": "ROLE-24",
  "detail": "类型化导入预览、目标命令版本/来源、重复冲突、原回执和终端协商；import.preview;import.commitValidated",
  "boundary": "不开放任意表名/SQL；原子单元不能perItem拆半；U23参数详情另建",
  "query": "outputJob.get"
 },
 "ADM-03": {
  "name": "审计恢复与安全诊断",
  "role": "ROLE-24",
  "detail": "业务回执/日志/源指纹/修复批准与安全事件；correction.executeApproved",
  "boundary": "诊断权限不等重放效力；原结果unknown只对账；完整审计查询G14",
  "query": "outputJob.get"
 },
 "MGT-01": {
  "name": "经营指标与风险解释",
  "role": "ROLE-25",
  "detail": "按授权主体看销售交付质量库存成本资金概况、数据截点和指标版",
  "boundary": "域明细只读作来源线索，不能替完整经营聚合；指标完整读G15",
  "query": "financialDocument.list;costCalculation.list"
 },
 "MGT-02": {
  "name": "跨部门决策与改进闭环",
  "role": "ROLE-25",
  "detail": "异常责任、限定决策、措施接收、验证与成效对照",
  "boundary": "批准建议不自动执行所有域；任务转交与完成分开；G15",
  "query": "qualityCase.list;maintenanceOrder.list"
 },
 "MGT-03": {
  "name": "价格敞口套保与资金计划",
  "role": "ROLE-25;ROLE-19",
  "detail": "现货/预测/理论持仓与实际交易、价格单位/币种/交易日分列；price.approveObservation;exposure.publishSnapshot;hedge.recordTrade 等",
  "boundary": "只有另授记录/审核角色操作；无外部交易指令，完整持仓/计划读G15",
  "query": "marketPriceSeries.list;marketPriceObservation.list"
 },
 "FIN-07": {
  "name": "费用与员工报销控制台",
  "role": "费用经办/财务复核/部门审核；职责分离受控",
  "detail": "按法人/费用性质/往来方或员工/费用及control状态分区；草稿、债务、成本贡献、付款核销分别钻取",
  "boundary": "草稿→批准；active/restricted/reversed/superseded分别展示；内预提无外部债务",
  "query": ""
 }
};
