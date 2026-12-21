// @ts-nocheck — 视觉稿原样移植（七十六节）：类型放宽，行为以视觉稿为准
// 本原型既有一级导航与域内办理页签：直接取自 App.jsx 的 navigation 与 workspace-sections，
// 页签说明（hint）与交接词（handoff）都是现行正文原文，流程导航只做顺序呈现，不改写业务含义。
export const navigation=[
 {
  "id": "workbench",
  "name": "我的工作",
  "short": "首页",
  "description": "从本人待办、异常和跨岗交接开始。"
 },
 {
  "id": "customer-demand",
  "name": "客户与需求",
  "short": "需求",
  "description": "编制需求、核独立批准、分批转入已有订单，客户身份与信用授权分开核。"
 },
 {
  "id": "product-specification",
  "name": "产品与工程",
  "short": "工程",
  "description": "编制固定图纸与定义版的技术草稿；基础身份发布与技术整包发布分开。"
 },
 {
  "id": "planning",
  "name": "计划与排程",
  "short": "计划",
  "description": "核任务来源、冻结输入、比较仿真，再核对正式释放条件。"
 },
 {
  "id": "production",
  "name": "生产执行",
  "short": "生产",
  "description": "登记真实现场执行和报工，分清实际占用与计划预约。"
 },
 {
  "id": "tooling",
  "name": "模具与工装",
  "short": "模具",
  "description": "模具定义、技术验收、实际保管、占用与维修寿命分别核；ready不等到位或可开机。"
 },
 {
  "id": "equipment",
  "name": "设备与资源",
  "short": "设备",
  "description": "设备定义、计划能力、实际投用与技术资格分开办理；发布能力不清占用、不发开机指令。"
 },
 {
  "id": "warehouse",
  "name": "物料与仓储",
  "short": "物料",
  "description": "核实物、来源、质量与分量，预约不代表已经领料。"
 },
 {
  "id": "quality",
  "name": "质量与处置",
  "short": "质量",
  "description": "保留原检验，处置批准与实际用途放行分两步。"
 },
 {
  "id": "procurement",
  "name": "采购与供应",
  "short": "采购",
  "description": "逐行核需求、审核指定报价修订，采购和实收分责办理。"
 },
 {
  "id": "finance",
  "name": "资金与核销",
  "short": "资金",
  "description": "核真实款与真实债务，分别看核销、用途、余额与原估值。"
 },
 {
  "id": "people",
  "name": "人事与资格",
  "short": "人事",
  "description": "员工档案、有效任职、合同与作业资格分开办理；行政归口不代真实雇主，资格不代开工许可。"
 },
 {
  "id": "document-review",
  "name": "文件与知识",
  "short": "文件",
  "description": "上传检疫、正式修订、独立审阅、发布与当前读取分开；文件票据不授业务执行权。"
 },
 {
  "id": "account-access",
  "name": "账号与权限",
  "short": "权限",
  "description": "员工与账号分开，按准确角色、范围、有效窗与独立依据办理派任、有限委托及紧急访问。"
 },
 {
  "id": "configuration",
  "name": "配置与终端",
  "short": "配置",
  "description": "按规则、主资料、受控导入、终端与消息各自责任办理；草稿、批准、发布和实际执行分别留据。"
 },
 {
  "id": "correction-recovery",
  "name": "审计恢复与安全诊断",
  "short": "恢复",
  "description": "按独立已批计划办理有限更正；临时占用须分别核会话结束、原命令终态和当前守卫。"
 },
 {
  "id": "reports",
  "name": "报表与经营",
  "short": "报表",
  "description": "先看口径、截止与完整性，再进入获权来源。"
 },
 {
  "id": "collaboration",
  "name": "跨岗协同",
  "short": "协同",
  "description": "看清前岗已完成什么、本岗接什么、下一步交给谁。"
 },
 {
  "id": "messages",
  "name": "任务消息",
  "short": "消息",
  "description": "查看与当前任务相关的提醒；已通知不代表业务已完成。"
 },
 {
  "id": "customer-service",
  "name": "企业服务与模型额度",
  "short": "服务",
  "description": "查看本企业服务、升级需求与模型额度；各项权限和费用分别核对。"
 }
];

export const domainPaths={
 "planning": {
  "label": "计划工作区",
  "steps": [
   {
    "route": "production-sources",
    "title": "需求齐套与生产来源",
    "hint": "逐行说明订单和备库来源，完整编制后交独立审核；正式发布才登记生产来源，不自动派工、预约或领料。",
    "handoff": ""
   },
   {
    "route": "production-plan-intake",
    "title": "生产单排程接收",
    "hint": "接收本会话已发布生产单的原回执与来源分量；未齐排程依据逐项补齐，不套用另一候选。",
    "handoff": ""
   },
   {
    "route": "planning",
    "title": "冻结仿真与排程",
    "hint": "核冻结依据和资源约束，比较排程候选；正式安排、派工接受及现场发生分别办理。",
    "handoff": ""
   },
   {
    "route": "dispatch-commitments",
    "title": "派工分解与资源材料承诺",
    "hint": "读取已发布的工序安排、资源预约、材料承诺和并行前置，分清责任交接与现场实际；本页不重复派工或再次预留材料。",
    "handoff": ""
   },
   {
    "route": "production-remainder",
    "title": "余量重排、关闭与重开",
    "hint": "核已完成、关闭、移出与原可处理量后，只处理尚未发生的余量；重开产生新意图，旧预约、实际占用及物料事实分别保留。",
    "handoff": ""
   }
  ]
 },
 "configuration": {
  "label": "受控配置工作区",
  "steps": [
   {
    "route": "rule-drafts",
    "title": "规则参数编制",
    "hint": "编制完整业务参数与范围；保存草稿不授正式规则或业务效力。",
    "handoff": ""
   },
   {
    "route": "quality-policy-materials",
    "title": "质量完整材料编制",
    "hint": "按完整固定采纳与原件编制新的质量材料；旧稿保持原样，保存后仍需独立校验、审核与原生转换。",
    "handoff": ""
   },
   {
    "route": "master-imports",
    "title": "主资料与受控导入",
    "hint": "核原文件、完整业务单元和原批准；预览、法人场地资料、期初与停用分责。",
    "handoff": ""
   },
   {
    "route": "terminal-governance",
    "title": "终端设备与内部通知",
    "hint": "软件身份、设备来源、绑定与范围内消息分开；登记不授业务权，通知不代完成。",
    "handoff": ""
   },
   {
    "route": "configuration-governance",
    "title": "校验审批与能力治理",
    "hint": "按准确职责校验、评估、独立审核与治理能力；质量内部阶段仅诊断，由原组合任务自动带过来。",
    "handoff": ""
   },
   {
    "route": "account-access",
    "title": "账号与权限",
    "hint": "账号、角色派任与权限办理（ADM-01 段）。",
    "handoff": ""
   }
  ]
 },
 "reports": {
  "label": "经营阅读工作区",
  "steps": [
   {
    "route": "management-overview",
    "title": "经营指标与风险解释",
    "hint": "先核范围、口径、双截止与完整来源；本页只读，风险解释不代业务批准。",
    "handoff": ""
   },
   {
    "route": "improvement-cases",
    "title": "跨部门决策与改进闭环",
    "hint": "计划、本人接责、措施、领域原结果、独立验证与关闭各自形成事实；本页不代原领域办理。",
    "handoff": ""
   },
   {
    "route": "price-risk-plan",
    "title": "价格敞口套保与资金计划",
    "hint": "计划、本人接责、措施、领域原结果、独立验证与关闭各自形成事实；本页不代原领域办理。",
    "handoff": ""
   },
   {
    "route": "controlled-output",
    "title": "数据模板与受控输出",
    "hint": "报表生成、模板审核、下载和打印分别办理，目录名称不表示文件已生成。",
    "handoff": ""
   }
  ]
 },
 "document-review": {
  "label": "文件与知识工作区",
  "steps": [
   {
    "route": "document-review",
    "title": "文件与审阅",
    "hint": "上传、检疫、修订、独立审阅与有权读取分别办理。",
    "handoff": ""
   },
   {
    "route": "knowledge-wiki",
    "title": "岗位知识库",
    "hint": "来源编制、独立发布、固定入库和本人阅读分责；知识不代业务批准。",
    "handoff": ""
   },
   {
    "route": "controlled-output",
    "title": "数据模板与受控输出",
    "hint": "先核数据集、模板和公式的原版及独立审核，再安排文件生成；文件备好、下载和实际打印分别办理。",
    "handoff": ""
   },
   {
    "route": "customer-service",
    "title": "企业服务与模型额度",
    "hint": "企业服务与模型额度的申请、配给与核对（SVC-01 段）。",
    "handoff": ""
   }
  ]
 },
 "customer-demand": {
  "label": "销售工作区",
  "steps": [
   {
    "route": "customer-demand",
    "title": "客户与需求",
    "hint": "需求编制、授权和分批转单，客户身份与信用分开核。",
    "handoff": ""
   },
   {
    "route": "quotation",
    "title": "报价与审价",
    "hint": "核价格的计算方式和独立审价；发布不代表客户接受，反向不付款退款。",
    "handoff": ""
   },
   {
    "route": "sales-orders",
    "title": "订单与分批交付",
    "hint": "先编完整订单，按独立批准形成订单，再分别确认分批交付和发布商业条款。",
    "handoff": ""
   },
   {
    "route": "order-lifecycle",
    "title": "订单变更与余量",
    "hint": "先核完整变更与独立批准，再应用；关闭和恢复只处理原有界余量，不倒回发货或自动恢复原资源。",
    "handoff": ""
   },
   {
    "route": "customer-engineering",
    "title": "客户工程确认",
    "hint": "客户代表有权、客户原话、独立核验与内部采用分别办理；逐项条件和当前限制仍影响后续用途。",
    "handoff": ""
   },
   {
    "route": "sales-handoff",
    "title": "履约风险与岗位交接",
    "hint": "按当前承诺批次和各域原件跟进未完责任；此页只读，接收、发货与结算仍由准确责任域办理。",
    "handoff": ""
   }
  ]
 },
 "product-specification": {
  "label": "工程工作区",
  "steps": [
   {
    "route": "product-specification",
    "title": "规格与参数编制",
    "hint": "按固定图纸和定义编制技术草稿，不改原正式版本。",
    "handoff": ""
   },
   {
    "route": "engineering-bundle",
    "title": "路线与用料编制",
    "hint": "先编工序先后和参数，再把用料绑定到已保存的路线。整包审核发布仍在制作，草稿不能直接用于生产。",
    "handoff": ""
   },
   {
    "route": "engineering-parameters",
    "title": "工序参数清单",
    "hint": "先编完整工序参数清单，按原正文独立审核后发布固定版本；发布清单不自动更新旧路线。",
    "handoff": ""
   },
   {
    "route": "engineering-change",
    "title": "工程变更与适用范围",
    "hint": "先核完整影响范围再独立批准；预览和等价规则都不直接改在制实物。",
    "handoff": ""
   }
  ]
 },
 "people": {
  "label": "人事与薪资工作区",
  "steps": [
   {
    "route": "people",
    "title": "任职与资格",
    "hint": "档案、有效任职、合同与资格分开；行政归口不代真实雇主，今天离职不抹历史劳动。",
    "handoff": ""
   },
   {
    "route": "payroll-calculation",
    "title": "工资与提成草算",
    "hint": "核原劳动、历史任职与固定规则，冻结草算并比较来源差异；草算不发布工资责任或发款。",
    "handoff": ""
   },
   {
    "route": "payroll-settlement",
    "title": "工资发布与清偿",
    "hint": "调整草稿不改变责任；正式发布与原成功款项清偿分别核，申诉获批不代表整批工资获批。",
    "handoff": ""
   }
  ]
 },
 "procurement": {
  "label": "采购工作区",
  "steps": [
   {
    "route": "procurement",
    "title": "需求与报价核准",
    "hint": "先核准逐行需求、审核指定报价，完成后才进入采购单编制。",
    "handoff": ""
   },
   {
    "route": "purchase-order",
    "title": "采购单编制与签发",
    "hint": "承接获准需求，保存完整草稿与修订，再复核全部行签发；各页独立业务数据，不自动搬用前页结果。",
    "handoff": "→"
   },
   {
    "route": "subcontracting",
    "title": "委外协议与交接",
    "hint": "协议与新承诺、真实发出和分次回收、并行辅料及商业核价分别办理；签发不代表实物已发生。",
    "handoff": ""
   },
   {
    "route": "material-conversion",
    "title": "废铝换棒与转换",
    "hint": "独立转换没有生产工序；逐炉输入、逐输出归属、损耗与双量纲对账分别办理，不把绑定原实收再入库。",
    "handoff": ""
   }
  ]
 },
 "quality": {
  "label": "质量工作区",
  "steps": [
   {
    "route": "inspection-standards",
    "title": "标准与检验准备",
    "hint": "先核来源，编制发布标准与方法，再按明确正式版准备并开立检验。新发布不改旧固定历史。",
    "handoff": ""
   },
   {
    "route": "inspection",
    "title": "采样、原值与检验结果",
    "hint": "先核样件与实际测量，再保原值、选择依据与结果版本；不直接放行库存。",
    "handoff": "→"
   },
   {
    "route": "quality",
    "title": "隔离品用途与处置",
    "hint": "不通过或隔离后，分别整理处置、独立审阅，再另办有界用途放行。",
    "handoff": "需处置时 →"
   },
   {
    "route": "quality-scope",
    "title": "免检与件质量",
    "hint": "",
    "handoff": ""
   },
   {
    "route": "quality-case",
    "title": "客诉与整改验证",
    "hint": "登记客户问题、落实措施、独立验证效果，再核客户回应和批准关闭；关闭不自动退货、退款或放行库存。",
    "handoff": ""
   }
  ]
 },
 "finance": {
  "label": "资金工作区",
  "steps": [
   {
    "route": "period-close",
    "title": "期间结账与受控更正",
    "hint": "结账前核完整未结责任；确需更正时只在批准范围和时窗内有限重开，执行后还需重新核对结账。",
    "handoff": ""
   },
   {
    "route": "sales-settlement",
    "title": "销售结算与来源",
    "hint": "核真实交付来源、原价税和接受容量，确认债务或贷项；不自动开票、收款或核销。",
    "handoff": ""
   },
   {
    "route": "invoicing",
    "title": "税票登记与期间审核",
    "hint": "核对外部已开具税票与原债务分量，另记作废证据；关闭和有限重开分别办理，不代开票、收付款或核销。",
    "handoff": "分责办理 ·"
   },
   {
    "route": "payments",
    "title": "实际收付、票据与计划",
    "hint": "记录已发生的真实收付；票据观察、用途准入与计划预测分别办理。本页办理不发送银行指令。",
    "handoff": "分责办理 ·"
   },
   {
    "route": "finance",
    "title": "资金与债务核销",
    "hint": "从原资金与真实债务核对有界分量；核销不是付款，反核销不是退款。",
    "handoff": "→"
   },
   {
    "route": "costing",
    "title": "成本核算与用途链",
    "hint": "核五源、期初和真实分母，完整才冻结成本版；发布读取原结果并核当前发布头，材料用途重归与物量、付款分责。",
    "handoff": ""
   },
   {
    "route": "expenses",
    "title": "费用、报销与用途控制",
    "hint": "分清报销、外部应付和内部预提；准确修订获准才形成正式费用，六类用途及双版本独立核对，费用控制不发付款退款。",
    "handoff": ""
   }
  ]
 },
 "equipment": {
  "label": "设备工作区",
  "steps": [
   {
    "route": "equipment",
    "title": "设备定义、能力与投用",
    "hint": "设备定义与生产资源是不同身份；容量、日历用于计划，实际投用后仍需独立验收和资格。",
    "handoff": ""
   },
   {
    "route": "equipment-maintenance",
    "title": "报障、维修与备件",
    "hint": "报障、本人接单、实际开工与材料分别留事实；完工仍待独立验收，不自动恢复资格、清占用或再领材料。",
    "handoff": ""
   },
   {
    "route": "equipment-qualification",
    "title": "独立复验与有限恢复",
    "hint": "安全、功能与产品试产各留原值；同依据必要验收齐后另办有限恢复，不自动开机、清占用或结束所有停机。",
    "handoff": ""
   },
   {
    "route": "energy-metering",
    "title": "表计与读数",
    "hint": "原观察、独立确认与标准用量分别办理；倍率边界缺原值须先补证，不猜倍率或插值。",
    "handoff": ""
   },
   {
    "route": "energy-allocation",
    "title": "能源分摊与估值",
    "hint": "核互斥计量边界、完整承接量、原份额和估值；反向金额不自动释放物量或退款。",
    "handoff": ""
   }
  ]
 },
 "production": {
  "label": "生产工作区",
  "steps": [
   {
    "route": "production",
    "title": "现场执行与占用",
    "hint": "核真实执行、阶段、实际人员与占用；结束执行不自动清现实占用，也不等报工或耗料。",
    "handoff": ""
   },
   {
    "route": "reporting",
    "title": "人工自动报工与纠正",
    "hint": "分别核实际产出、材料路线与工时；同设备事件跨人工/自动只登记一次。质量、工资、成本分别接力。",
    "handoff": "按真实发生另办 ·"
   },
   {
    "route": "actual-observation",
    "title": "现场观察与交接",
    "hint": "历史观察只归档；最后占用解除后还需重新确认整体现场。",
    "handoff": ""
   }
  ]
 },
 "tooling": {
  "label": "模具工作区",
  "steps": [
   {
    "route": "tooling",
    "title": "模具定义与技术验收",
    "hint": "先定义模具与真实腔数，再分别核试模和技术资格；合格不代表已到位或可开机。",
    "handoff": ""
   },
   {
    "route": "tooling-custody",
    "title": "借还、位置与实际交接",
    "hint": "筹备交接不动位置，实际发出仍在途，收到后才记受领；归还另走完整两腿。",
    "handoff": "保管另办 ·"
   },
   {
    "route": "tooling-lifecycle",
    "title": "使用、维修与受控复用",
    "hint": "维修申请、实际作业、同维修复验后恢复分别办理；记录寿命不补未知期初，费用依据不等付款，退役再评估只到待资格。",
    "handoff": ""
   }
  ]
 },
 "warehouse": {
  "label": "仓储工作区",
  "steps": [
   {
    "route": "warehouse",
    "title": "暂收实收与计价",
    "hint": "实际到货、采购来源、数量确认、计价和质量分轴办理；暂收可有隔离库存。",
    "handoff": ""
   },
   {
    "route": "inventory",
    "title": "库存作业与领退",
    "hint": "按真实成员和原预约办理原子移位、领退与保管接力；受领不冒生产耗用。",
    "handoff": ""
   },
   {
    "route": "stocktake",
    "title": "盘点与差额处理",
    "hint": "先固定盘点范围与基线，再记实际观察、独立复核和有据差额；计数提交不调账。",
    "handoff": ""
   },
   {
    "route": "shipping",
    "title": "发货通知与实际出库",
    "hint": "先编制并批准通知，再核实际拣配、原预约与质量来源办理分批出库；关闭余量不返库存，客户签收与结算另办。",
    "handoff": ""
   },
   {
    "route": "transport-delivery",
    "title": "运输、签收、退回与费用",
    "hint": "运输原件登记与责任采用分开；客户退回许可不等实际返仓，运费核定与费用采用不等付款。沿原分量、签署与原应用逐步接力。",
    "handoff": ""
   }
  ]
 }
};
