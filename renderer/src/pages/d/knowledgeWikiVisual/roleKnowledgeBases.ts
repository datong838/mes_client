// @ts-nocheck — 视觉稿移植（九十节）
// 25 岗位知识库（W-L1 按《受控Wiki文章模板》字段重组升级）：每个岗位知识库的内容取自该岗真实业务域已有边界句/流程句，不编造。
// 数据来源（均为原型源码原句，points 逐字保留一字不改）：
// - src/domains/roleTaskHome/roleViews.json（25 岗 goal/preparation/boundary，唯一权威源；「接续职责」类 → sourcePage '#workbench'=RoleTaskHome）
// - 各岗业务域工作区源码（见每篇 sourcePage 对应页面 hash，均在 App.jsx 真实注册）。
// 文章字段：code:{库号}-ART-{序号}、category 六类（term/sop/policy/faq/case/training）、owner、version、status、sourcePage。
// 岗位库 kind:'role'、库级 status:'mounted'；mountedFrom=按 domain 映射挂载的领域库（正文不复制只引用）。
// status:'draft' 的未批准草稿不进入 AI 有效规范检索（每库标 1 篇草稿）。
// domain→领域库映射：sales→KB-D01、eng→KB-D02、plan/prod→KB-D03、quality→KB-D04、tooling→KB-D05、
// procurement→KB-D06、warehouse→KB-D07、finance→KB-D08、people→KB-D09、equipment→KB-D10、doc/admin→KB-D11。
export const roleKnowledgeBases = {
  // R01-03 sales：grep 出处 quotation/QuotationWorkspace.jsx qj-hint、customerDemand/、salesOrders/
  'KB-R01': {
    id: 'KB-R01', role: 'ROLE-01', name: '销售业务员岗位知识库',
    domain: 'sales', kind: 'role', status: 'mounted', mountedFrom: ['KB-D01'], version: 'v1',
    articles: [
      { code: 'R01-ART-001', title: '报价边界', category: 'policy', owner: '销售业务员', version: 'v1', status: 'approved', sourcePage: '#quotation',
        points: ['改期 ≠ 改价（交期变更不动单价）', '未税与含税不可混算', '价格待定保留空白，不写成 0', '检测服务按「项」计，不折算支数'] }, // QuotationWorkspace.jsx qj-hint 原句
      { code: 'R01-ART-002', title: '需求与转单职责', category: 'sop', owner: '销售业务员', version: 'v1', status: 'approved', sourcePage: '#customer-demand',
        points: ['需求、客户主档、转单和订单承诺，分别完成各自责任', '草稿、需求授权和转单分别办理；预测不形成订单承诺'] }, // CustomerDemandWorkspace/DemandAuthorizationWorkspace ui-hint 原句
      { code: 'R01-ART-003', title: '接续职责', category: 'training', owner: '销售业务员', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['将一份客户需求准备为可审报价', '需求与报价事实、客户授权范围', '价格/承诺另批准，不把预测当订单'] }, // roleViews.json ROLE-01 goal/preparation/boundary 原句
    ],
  },
  'KB-R02': {
    id: 'KB-R02', role: 'ROLE-02', name: '客服跟单岗位知识库',
    domain: 'sales', kind: 'role', status: 'mounted', mountedFrom: ['KB-D01'], version: 'v1',
    articles: [
      { code: 'R02-ART-001', title: '订单批次核对', category: 'sop', owner: '客服跟单', version: 'v1', status: 'approved', sourcePage: '#sales-orders',
        points: ['订单稿件、商业条款和交付批次分别核对', '确认交付承诺不代表已经完成生产或发货'] }, // SalesOrdersWorkspace ui-hint 原句
      { code: 'R02-ART-002', title: '交付链条分工', category: 'policy', owner: '客服跟单', version: 'v1', status: 'approved', sourcePage: '#shipping',
        points: ['通知、拣配准备、实际出库、运输签收和商业结算分别有真实结果', '由相应责任岗核对并决定；签收、退回和费用分别办理'] }, // ShippingWorkspace/TransportDeliveryWorkspace ui-hint 原句
      { code: 'R02-ART-003', title: '接续职责', category: 'training', owner: '客服跟单', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['协调一笔分批交付及其未完事项', '交付分量、缺料及客户变更', '不改已出库事实或在产工程版'] }, // roleViews.json ROLE-02 原句
    ],
  },
  'KB-R03': {
    id: 'KB-R03', role: 'ROLE-03', name: '销售主管岗位知识库',
    domain: 'sales', kind: 'role', status: 'mounted', mountedFrom: ['KB-D01'], version: 'v1',
    articles: [
      { code: 'R03-ART-001', title: '订单草稿审批边界', category: 'sop', owner: '销售主管', version: 'v1', status: 'approved', sourcePage: '#sales-orders',
        points: ['保存只收到草稿，不产生正式订单、分批承诺或已批准商业条款', '先核客户、法律主体、厂区和原文件，再编候选数量、交期、计价与税'] }, // OrderDraftWorkspace ui-hint 原句
      { code: 'R03-ART-002', title: '确认与物化分工', category: 'policy', owner: '销售主管', version: 'v1', status: 'approved', sourcePage: '#order-lifecycle',
        points: ['物化成功后取得正式行和商业条款，确认与分批承诺再独立办理', '候选量的相等只说明本次算术相等'] }, // OrderMaterializationWorkspace/OrderConfirmationPreparationWorkspace ui-hint 原句
      { code: 'R03-ART-003', title: '接续职责', category: 'training', owner: '销售主管', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['审查一项商业承诺或变更', '准确草稿修订、价格与影响', '商业批准不代信用放行或客户工程确认'] }, // roleViews.json ROLE-03 原句
    ],
  },
  // R04-05 eng：grep 出处 engineeringBundle/EngineeringBundleWorkspace.jsx、EngineeringPublicationDetails.jsx
  'KB-R04': {
    id: 'KB-R04', role: 'ROLE-04', name: '产品工程师岗位知识库',
    domain: 'eng', kind: 'role', status: 'mounted', mountedFrom: ['KB-D02'], version: 'v1',
    articles: [
      { code: 'R04-ART-001', title: '工程包这一步能办什么', category: 'policy', owner: '产品工程师', version: 'v1', status: 'approved', sourcePage: '#engineering-bundle',
        points: ['路线、用料、规格和质量要求各自有原版，整包审核通过后才能另行发布', '发布 ≠ 已生效：正式发布仍需核当前客户条件及全部依据，之后才交计划等岗位使用', '修订 ≠ 原单作废：修改保留原版记录，改内容须新组包；原单不因修订而作废'] }, // EngineeringBundleWorkspace 这一步能办什么面板原句
      { code: 'R04-ART-002', title: '接续职责', category: 'training', owner: '产品工程师', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['准备一套可评审的规格路线BOM', '工程成员与客户需求、原版本', '保存草稿不等发布；在制不自动换版'] }, // roleViews.json ROLE-04 原句
    ],
  },
  'KB-R05': {
    id: 'KB-R05', role: 'ROLE-05', name: '工艺负责人岗位知识库',
    domain: 'eng', kind: 'role', status: 'mounted', mountedFrom: ['KB-D02'], version: 'v1',
    articles: [
      { code: 'R05-ART-001', title: '发布后交给哪些岗位', category: 'training', owner: '工艺负责人', version: 'v1', status: 'approved', sourcePage: '#engineering-bundle',
        points: ['计划岗位核对本次工程版本、生产来源及客户条件；质量岗位核对本版检验方案与实际检验任务', '发布 ≠ 已生效：查阅或前往工作区不代表对方已接收，也不生成生产、检验或现场任务'] }, // EngineeringPublicationDetails.jsx 原句
      { code: 'R05-ART-002', title: '接续职责', category: 'training', owner: '工艺负责人', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['评审并发布一套受控工程依据', '完整工程包、试样/资格与批准', '发布范围与订单实例偏离分别说明'] }, // roleViews.json ROLE-05 原句
    ],
  },
  // R06 plan：grep 出处 productionSources/ProductionFrozenSimulation.jsx、ProductionPlanningPreparation.jsx、dispatchCommitments/
  'KB-R06': {
    id: 'KB-R06', role: 'ROLE-06', name: '计划员岗位知识库',
    domain: 'plan', kind: 'role', status: 'mounted', mountedFrom: ['KB-D03'], version: 'v1',
    articles: [
      { code: 'R06-ART-001', title: '冻结仿真边界', category: 'policy', owner: '计划员', version: 'v1', status: 'approved', sourcePage: '#production-sources',
        points: ['仿真只使用所选快照当时固定的参数；不重新读取当前资源补旧输入', '冻结结果不代表已发布排程、资源预约或材料预留'] }, // ProductionFrozenSimulation/ProductionPlanningPreparation 原句
      { code: 'R06-ART-002', title: '派工承诺边界', category: 'policy', owner: '计划员', version: 'v1', status: 'approved', sourcePage: '#dispatch-commitments',
        points: ['预约或预留不表示现场已到位；实际开工条件需另行核对', '接单记录不代表已经领料、实物受领或开工；任务保持待办，实际办理后再验完成条件'] }, // dispatchCommitments ui-hint 原句
      { code: 'R06-ART-003', title: '接续职责', category: 'training', owner: '计划员', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['将真实需求安排为可执行的正式任务', '任务/资源/材料与完整冻结输入', '仿真不等正式释放，预约不等现场开工'] }, // roleViews.json ROLE-06 原句
    ],
  },
  // R07-09 prod：grep 出处 shopFloor/ShopFloor.jsx、reporting/ReportingWorkspace.jsx、productionRemainder/
  'KB-R07': {
    id: 'KB-R07', role: 'ROLE-07', name: '生产主管岗位知识库',
    domain: 'prod', kind: 'role', status: 'mounted', mountedFrom: ['KB-D03'], version: 'v1',
    articles: [
      { code: 'R07-ART-001', title: '报工与入库边界', category: 'policy', owner: '生产主管', version: 'v1', status: 'approved', sourcePage: '#shop-floor',
        points: ['已报数量 ≠ 已入库 · 报工只记录本班产出，不生成质量结论', '暂收不等于已入库，差异待核前不更新库存用途'] }, // ShopFloor.jsx qj-hint 原句
      { code: 'R07-ART-002', title: '余量重排边界', category: 'faq', owner: '生产主管', version: 'v1', status: 'approved', sourcePage: '#production-remainder',
        points: ['旧作业可处理余量不加恢复量；恢复后只更新原关闭的已恢复额度，另生新可排意图', '历史5支意图已有3支真实采纳，剩2支不是再恢复5支'] }, // ProductionRemainderWorkspace 原句
      { code: 'R07-ART-003', title: '接续职责', category: 'training', owner: '生产主管', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['处理当班任务阻断并组织合法接力', '正式任务、当前约束与已发生事实', '不绕质量、期间、真实占用与资格门'] }, // roleViews.json ROLE-07 原句
    ],
  },
  'KB-R08': {
    id: 'KB-R08', role: 'ROLE-08', name: '班组长岗位知识库',
    domain: 'prod', kind: 'role', status: 'mounted', mountedFrom: ['KB-D03'], version: 'v1',
    articles: [
      { code: 'R08-ART-001', title: '人工与自动报工', category: 'sop', owner: '班组长', version: 'v1', status: 'approved', sourcePage: '#reporting',
        points: ['同设备事件不能人工、自动各记一遍；切换查看入口不改写原人员、工时或产生第二份效力', '本页只填本次产出与耗用，不改设备状态、不改读数、不发布文件、不下发任何业务指标'] }, // ReportingWorkspace REPORT_EXCEPTIONS 原句
      { code: 'R08-ART-002', title: '接单与开工', category: 'policy', owner: '班组长', version: 'v1', status: 'approved', sourcePage: '#dispatch-commitments',
        points: ['接单记录不代表已经领料、实物受领或开工；任务保持待办，实际办理后再验完成条件', '本页查询已发布派工，核对资源预约、材料预留和未完条件；不在此重复派工、领料或登记开工'] }, // dispatchCommitments ui-hint 原句
      { code: 'R08-ART-003', title: '接续职责', category: 'training', owner: '班组长', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['接好本班任务并记录实际执行', '真实assignment、人员/班次及当前资源', '本人/代录/实际作业员工分别记录'] }, // roleViews.json ROLE-08 原句
    ],
  },
  'KB-R09': {
    id: 'KB-R09', role: 'ROLE-09', name: '操作工岗位知识库',
    domain: 'prod', kind: 'role', status: 'mounted', mountedFrom: ['KB-D03'], version: 'v1',
    articles: [
      { code: 'R09-ART-001', title: '报工边界', category: 'policy', owner: '操作工', version: 'v1', status: 'approved', sourcePage: '#reporting',
        points: ['报工≠入库：本次只登记实际发生与实际耗用，不改设备状态、不改读数', '材料入出库、可用量与质量放行由仓储与质量岗位另行办理'] }, // ReportingWorkspace ui-hint 原句
      { code: 'R09-ART-002', title: '完成量与质量放行', category: 'faq', owner: '操作工', version: 'v1', status: 'approved', sourcePage: '#reporting',
        points: ['完成量 ≠ 质量放行：报工登记的是实际发生；产出分类为待检', '不因已报数量就成为合格可用库存，质量检验另行办理'] }, // ReportingWorkspace REPORT_EXCEPTIONS 原句
      { code: 'R09-ART-003', title: '接续职责', category: 'training', owner: '操作工', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['完成当前获权任务的实际记录', '当前工单、固定图纸、量纲与原事实', '结束执行不等报工或解除全部占用'] }, // roleViews.json ROLE-09 原句
    ],
  },
  // R10-11 quality：grep 出处 inspectionStandards/、quality/QualityWorkspace.jsx、qualityCase/
  'KB-R10': {
    id: 'KB-R10', role: 'ROLE-10', name: '检验员/化验员岗位知识库',
    domain: 'quality', kind: 'role', status: 'mounted', mountedFrom: ['KB-D04'], version: 'v1',
    articles: [
      { code: 'R10-ART-001', title: '任务开启边界', category: 'policy', owner: '检验员/化验员', version: 'v1', status: 'approved', sourcePage: '#inspection-standards',
        points: ['任务开启没有采样、测量、结果或质量放行；预定检验员不是实际测量人', '提交不触发仪器、不重新测量、不自动质量放行'] }, // inspectionStandards ui-hint 原句
      { code: 'R10-ART-002', title: '排他准备与登记', category: 'faq', owner: '检验员/化验员', version: 'v1', status: 'approved', sourcePage: '#inspection',
        points: ['登记成功不能当检测完成，未知只查原编号', '准备引用 ≠ 已固定采用'] }, // quality SameOrder 系列/inspectionStandards 原句
      { code: 'R10-ART-003', title: '接续职责', category: 'training', owner: '检验员/化验员', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['按固定标准记录原值并形成判定依据', '真实样本/炉次、标准版及原始结果', '原值、判定、处置和放行各保实际效力'] }, // roleViews.json ROLE-10 原句
    ],
  },
  'KB-R11': {
    id: 'KB-R11', role: 'ROLE-11', name: '质量负责人岗位知识库',
    domain: 'quality', kind: 'role', status: 'mounted', mountedFrom: ['KB-D04', 'KB-C03'], version: 'v1',
    articles: [
      { code: 'R11-ART-001', title: '处置与放行分工', category: 'sop', owner: '质量负责人', version: 'v1', status: 'approved', sourcePage: '#quality',
        points: ['先取得处置决定，再按当前源与余额办理实际放行', '已有处置决定；用途放行由有权责任岗另行办理，原检验判定不变'] }, // QualityWorkspace 原句
      { code: 'R11-ART-002', title: '客诉关案边界', category: 'policy', owner: '质量负责人', version: 'v1', status: 'approved', sourcePage: '#quality-case',
        points: ['客户原反馈、真实执行、独立复验与关案分别核责', '不把关案当退款或质量放行'] }, // qualityCase ui-hint 原句
      { code: 'R11-ART-003', title: '接续职责', category: 'training', owner: '质量负责人', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['处理一批隔离品的获准用途', '原判定、数量、批次与处置证据', '处置和具体数量用途边界明确，客诉措施不假造完成'] }, // roleViews.json ROLE-11 原句
    ],
  },
  // R12 tooling：grep 出处 toolingCustody/ToolingCustodyWorkspace.jsx（该域无 ≠ 句，用中文不等句）
  'KB-R12': {
    id: 'KB-R12', role: 'ROLE-12', name: '模具管理员岗位知识库',
    domain: 'tooling', kind: 'role', status: 'mounted', mountedFrom: ['KB-D05'], version: 'v1',
    articles: [
      { code: 'R12-ART-001', title: '交接两腿边界', category: 'sop', owner: '模具管理员', version: 'v1', status: 'approved', sourcePage: '#tooling-custody',
        points: ['筹备不是发出；发出不是收到。每条实际腿保留原任务、人员、时点与位置', '接收须由有权本人在专业桌面办理；发出与接收分别记录', '归还也重走真实两条腿：归还须另行筹备、登记实际发出并由厂内本人接收；原借出记录保留'] }, // ToolingCustodyWorkspace ui-hint 原句
      { code: 'R12-ART-002', title: '接收效力边界', category: 'policy', owner: '模具管理员', version: 'v1', status: 'approved', sourcePage: '#tooling-custody',
        points: ['接收不改变原技术资格、不解除占用，也不产生付款', '缺少寿命期初资料时仍为未知，运输次数不等于实际使用次数'] }, // ToolingCustodyWorkspace custody-reference 原句
      { code: 'R12-ART-003', title: '接续职责', category: 'training', owner: '模具管理员', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['办好一次真实模具交接与后续核验', '资产/当前保管头、资格与未决任务', '两腿分别记录，桌面本人接收；收模不等ready'] }, // roleViews.json ROLE-12 原句
    ],
  },
  // R13-14 procurement：grep 出处 procurement/、purchaseOrder/、subcontracting/
  'KB-R13': {
    id: 'KB-R13', role: 'ROLE-13', name: '采购员岗位知识库',
    domain: 'procurement', kind: 'role', status: 'mounted', mountedFrom: ['KB-D06'], version: 'v1',
    articles: [
      { code: 'R13-ART-001', title: '签发流程', category: 'sop', owner: '采购员', version: 'v1', status: 'approved', sourcePage: '#purchase-order',
        points: ['先核每份来源与单位 → 保存完整拟稿及逐行价格选择 → 校验与独立批准 → 一次完整签发 → 仓储/质量/财务各自接手', '逐份需求不丢，完整意图再签发。签采购，不代表货已到'] }, // procurement/purchaseOrder ui-hint 原句
      { code: 'R13-ART-002', title: '接续职责', category: 'training', owner: '采购员', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['把获批需求准备成可签发采购草稿', '申请/分量/供应商及数量价单位', '部分批准不等同草稿子集签发'] }, // roleViews.json ROLE-13 原句
    ],
  },
  'KB-R14': {
    id: 'KB-R14', role: 'ROLE-14', name: '采购主管/委外协调岗位知识库',
    domain: 'procurement', kind: 'role', status: 'mounted', mountedFrom: ['KB-D06'], version: 'v1',
    articles: [
      { code: 'R14-ART-001', title: '委外修订边界', category: 'policy', owner: '采购主管/委外协调', version: 'v1', status: 'approved', sourcePage: '#subcontracting',
        points: ['修订≠原单作废：修订生成完整新版本，原签发单、原批准及其已发生的发出、回收、质量与付款事实保留，不因修订作废原单', '修订保留原草稿版本与内容摘要并生成完整新版本'] }, // SubcontractingWorkspace/SubcontractDraftWorkspace ui-hint 原句
      { code: 'R14-ART-002', title: '委外流程与分工', category: 'sop', owner: '采购主管/委外协调', version: 'v1', status: 'approved', sourcePage: '#subcontracting',
        points: ['编制 → 核完整来源与独立批准 → 签发委外承诺 → 仓储真实发出、直交与回收 → 质量及财务接手', '采购跟进原承诺；仓库记录实物，质量决定用途，商业岗确认价格，财务按真实来源结算。互相接力，不替对方创造事实'] }, // SubcontractDraftWorkspace/purchaseOrder ui-hint 原句
      { code: 'R14-ART-003', title: '接续职责', category: 'training', owner: '采购主管/委外协调', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['组织一笔委外分次回收并说明余量', '真实协议/派出、物理分支及原归属', '责任R与未加工P分开，不重复实收/扣料'] }, // roleViews.json ROLE-14 原句
    ],
  },
  // R15-16 warehouse：grep 出处 receiving/、inventory/InventoryWorkspace.jsx、shipping/、transportDelivery/
  'KB-R15': {
    id: 'KB-R15', role: 'ROLE-15', name: '收货员/仓管岗位知识库',
    domain: 'warehouse', kind: 'role', status: 'mounted', mountedFrom: ['KB-D07'], version: 'v1',
    articles: [
      { code: 'R15-ART-001', title: '收货分解', category: 'sop', owner: '收货员/仓管', version: 'v1', status: 'approved', sourcePage: '#warehouse',
        points: ['实物、采购绑定、数量确认、计价和质量各有依据；一次「收货」不会全部完成', '暂收/无计划可形成真实隔离库存，但不等数量已确认或质量放行', '原收货、采购行及数量修订、sourceBinding、父scope分别核', '补绑定不重收；100确认40仍只100，父残60+子40'] }, // ReceivingWorkspace ui-hint/route 原句（App 路由 warehouse→ReceivingWorkspace）
      { code: 'R15-ART-002', title: '暂收入库边界', category: 'policy', owner: '收货员/仓管', version: 'v1', status: 'approved', sourcePage: '#inventory',
        points: ['暂收≠已入库：暂收区物料未完成验收前不计入可用库存', '可用量按原库存腿、预约与实际受领分别核，未知不补 0'] }, // InventoryWorkspace ui-hint 原句
      { code: 'R15-ART-003', title: '接续职责', category: 'training', owner: '收货员/仓管', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['接收一批实物并接好待确认责任', '实际物权/保管/位置/来源与原事件', '暂收、确认、价格、质量独立；补绑定不再入库'] }, // roleViews.json ROLE-15 原句
    ],
  },
  'KB-R16': {
    id: 'KB-R16', role: 'ROLE-16', name: '发货员/物流调度岗位知识库',
    domain: 'warehouse', kind: 'role', status: 'mounted', mountedFrom: ['KB-D07'], version: 'v1',
    articles: [
      { code: 'R16-ART-001', title: '发货链条分解', category: 'sop', owner: '发货员/物流调度', version: 'v1', status: 'approved', sourcePage: '#shipping',
        points: ['通知、拣配准备、实际出库、运输签收和商业结算分别有真实结果', '本页查询已发布派工，核对资源预约、材料预留和未完条件；不在此重复派工、领料或登记开工'] }, // ShippingWorkspace/dispatchCommitments ui-hint 原句
      { code: 'R16-ART-002', title: '签收退回与盘点边界', category: 'policy', owner: '发货员/物流调度', version: 'v1', status: 'approved', sourcePage: '#transport-delivery',
        points: ['由相应责任岗核对并决定；签收、退回和费用分别办理', '核对仓库、范围、计划时间及盘点政策；草稿不等于开盘', '核对获准范围及固定账面截点；开盘不调整库存'] }, // TransportDeliveryWorkspace/StocktakeWorkspace 原句
      { code: 'R16-ART-003', title: '接续职责', category: 'training', owner: '发货员/物流调度', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['把一笔获准发货落实到真实交付', '通知/拣配/放行/出库/运输与签收', '通知不扣账，签收不再次出库'] }, // roleViews.json ROLE-16 原句
    ],
  },
  // R17-19 finance：grep 出处 invoicing/、finance/AllocationCasePanel.jsx、payments/、costing/、priceRiskPlan/
  'KB-R17': {
    id: 'KB-R17', role: 'ROLE-17', name: '结算会计岗位知识库',
    domain: 'finance', kind: 'role', status: 'mounted', mountedFrom: ['KB-D08'], version: 'v1',
    articles: [
      { code: 'R17-ART-001', title: '税票登记边界', category: 'sop', owner: '结算会计', version: 'v1', status: 'approved', sourcePage: '#invoicing',
        points: ['登记已存在的税票，逐行核债务分量；作废、收付、核销和关期分别办理', '红冲不删原票：冲红引用真实原票/原行及当前信用额度，量价税分轴；不能直接抹原税票'] }, // invoicing ui-hint 原句
      { code: 'R17-ART-002', title: '作废边界', category: 'policy', owner: '结算会计', version: 'v1', status: 'approved', sourcePage: '#invoicing',
        points: ['作废不减债：作废证据不等退款或债务取消，原债、原付款与本金均保', '释放只恢复接受来源占用，不撤报价接受，不是退款'] }, // invoicing/ServiceCasePanel ui-hint 原句
      { code: 'R17-ART-003', title: '接续职责', category: 'training', owner: '结算会计', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['把真实来源编为可追溯结算并交后继', '逐来源/价格/币税/容量及准确映射', '折让批准不减债；发票登记不造新债'] }, // roleViews.json ROLE-17 原句
    ],
  },
  'KB-R18': {
    id: 'KB-R18', role: 'ROLE-18', name: '出纳岗位知识库',
    domain: 'finance', kind: 'role', status: 'mounted', mountedFrom: ['KB-D08'], version: 'v1',
    articles: [
      { code: 'R18-ART-001', title: '核销边界', category: 'policy', owner: '出纳', version: 'v1', status: 'approved', sourcePage: '#finance',
        points: ['付款与债务分别核对；核销不等于新的付款', '核销与反核销均未发送银行转账或退款'] }, // finance/AllocationCasePanel 原句（该面板已引用 KB-R18）
      { code: 'R18-ART-002', title: '银行指令边界', category: 'faq', owner: '出纳', version: 'v1', status: 'approved', sourcePage: '#payments',
        points: ['零余额/在途结清摘要，待获权本地登记，不发送银行指令', '原结果仅说明当次效力；当前余额另行读取'] }, // payments/AccountsPanel、finance/AllocationCasePanel 原句
      { code: 'R18-ART-003', title: '接续职责', category: 'training', owner: '出纳', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['登记一笔真实款项并办理有界核销', '真实账户/成功行/双预算/双币估值', '登记不发银行转账；反核销不退款'] }, // roleViews.json ROLE-18 原句
    ],
  },
  'KB-R19': {
    id: 'KB-R19', role: 'ROLE-19', name: '财务主管/成本会计岗位知识库',
    domain: 'finance', kind: 'role', status: 'mounted', mountedFrom: ['KB-D08'], version: 'v1',
    articles: [
      { code: 'R19-ART-001', title: '成本来源边界', category: 'policy', owner: '财务主管/成本会计', version: 'v1', status: 'approved', sourcePage: '#costing',
        points: ['先核实际来源，再看冻结版本。成本用途调整与实际物量、库存和付款分责', '只读本范围，不返回全源预算、其他目标、费用或金额；遮蔽不等0或NULL事实'] }, // CostingWorkspace/priceRiskPlan ui-hint 原句
      { code: 'R19-ART-002', title: '套保与资金计划边界', category: 'faq', owner: '财务主管/成本会计', version: 'v1', status: 'approved', sourcePage: '#price-risk-plan',
        points: ['套保记录 ≠ 真实交易：登记与核准只是风险台账动作，不等于已下单、已成交或已付款', '预测 ≠ 到账：资金计划预测金额不产生银行余额，也不代表已付款'] }, // PriceRiskPlanWorkspace 原句
      { code: 'R19-ART-003', title: '接续职责', category: 'training', owner: '财务主管/成本会计', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['核对成本和期间阻断后受控处理', '实际成本来源/用途/水位与关闭范围', '重开保历史且限定授权；未来重算不清真实占用'] }, // roleViews.json ROLE-19 原句
    ],
  },
  // R20 people：grep 出处 payrollCalculation/、peopleQualifications/
  'KB-R20': {
    id: 'KB-R20', role: 'ROLE-20', name: '人事/薪资专员岗位知识库',
    domain: 'people', kind: 'role', status: 'mounted', mountedFrom: ['KB-D09'], version: 'v1',
    articles: [
      { code: 'R20-ART-001', title: '草算流程', category: 'sop', owner: '人事/薪资专员', version: 'v1', status: 'approved', sourcePage: '#payroll-calculation',
        points: ['核期间与员工范围 → 对齐原劳动、考勤和历史任职 → 核项目/共享/尾差 → 冻结草算原版 → 交独立复核', '草算不发布责任、不发送工资'] }, // payrollCalculation ui-hint 原句
      { code: 'R20-ART-002', title: '工资来源边界', category: 'policy', owner: '人事/薪资专员', version: 'v1', status: 'draft', sourcePage: '#payroll-calculation',
        points: ['实际劳动、固定项、手工项和尾差各有依据；草算不改变工资责任或实际支付', '预计兑现仍是估算，不能直接转为工资责任或付款'] }, // payrollCalculation ui-hint 原句
      { code: 'R20-ART-003', title: '知识与私密范围', category: 'faq', owner: '人事/薪资专员', version: 'v1', status: 'approved', sourcePage: '#people',
        points: ['KB-D09/KB-R20与AI仅解释获权政策、原时间范围及缺项；不补精确时刻、签批准或扩大个人信息读取', '本人及受准代办只能沿其有限阅读范围办理，不因组织入口获得全部合同或薪资原件'] }, // peopleQualifications Assignment/RenewalCasePanel 原句（已引用 KB-R20；App 路由 people→PeopleQualificationsWorkspace）
    ],
  },
  // R21-22 equipment：grep 出处 equipmentMaintenance/、equipmentQualification/、energyMetering/、energyAllocation/
  'KB-R21': {
    id: 'KB-R21', role: 'ROLE-21', name: '维修员/设备主管岗位知识库',
    domain: 'equipment', kind: 'role', status: 'mounted', mountedFrom: ['KB-D10'], version: 'v1',
    articles: [
      { code: 'R21-ART-001', title: '报障与维修记实', category: 'sop', owner: '维修员/设备主管', version: 'v1', status: 'approved', sourcePage: '#equipment-maintenance',
        points: ['报障、本人承责、实际维修、材料和完工各自记实；复验与恢复另有责任', '报障不等维修完成，试机、独立复验与恢复分别办理', '邀约不等实际承责'] }, // equipmentMaintenance 原句
      { code: 'R21-ART-002', title: '复验复机边界', category: 'policy', owner: '维修员/设备主管', version: 'v1', status: 'approved', sourcePage: '#equipment-qualification',
        points: ['复验复机与资源影响 · 先核依据与实际检查，再决定哪一Scope在何时有效', '本次结果为填写内容；复验登记与设备恢复分别办理'] }, // EquipmentQualificationWorkspace 原句
      { code: 'R21-ART-003', title: '接续职责', category: 'training', owner: '维修员/设备主管', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['完成一次有据维修并交独立复验', '原报障/责任/实际作业、备件与影响', '完修不等恢复资格，恢复不启机或清hold'] }, // roleViews.json ROLE-21 原句
    ],
  },
  'KB-R22': {
    id: 'KB-R22', role: 'ROLE-22', name: '能源管理员岗位知识库',
    domain: 'equipment', kind: 'role', status: 'mounted', mountedFrom: ['KB-D10'], version: 'v1',
    articles: [
      { code: 'R22-ART-001', title: '换表与读数边界', category: 'policy', owner: '能源管理员', version: 'v1', status: 'approved', sourcePage: '#energy-metering',
        points: ['换表：核回卷与换表两端真实记录，不直接相减不同表读数', '用量：核同一区间读数、边界与倍率；缺读不插值', '表计绑定换表与读数：原观察、当前确认、标准用量及金额成本分轴'] }, // EnergyMeteringWorkspace 原句
      { code: 'R22-ART-002', title: '分摊边界', category: 'policy', owner: '能源管理员', version: 'v1', status: 'approved', sourcePage: '#energy-allocation',
        points: ['能源分摊异常与成本交接 · 原物理量、分量、份额、未分摊及净估值各自有账', '核同一区间读数、边界与倍率；缺读不插值'] }, // energyAllocation/EnergyMeteringWorkspace ui-hint 原句
      { code: 'R22-ART-003', title: '接续职责', category: 'training', owner: '能源管理员', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['核对一段真实读数并形成可解释分摊', '计量/倍率/绑定版、真实消耗及估值', '换表不改旧示数；预测不冒实测'] }, // roleViews.json ROLE-22 原句
    ],
  },
  // R23 doc：grep 出处 documentReview/DocumentReviewWorkspace.jsx
  'KB-R23': {
    id: 'KB-R23', role: 'ROLE-23', name: '文控员/审阅人岗位知识库',
    domain: 'doc', kind: 'role', status: 'mounted', mountedFrom: ['KB-D11'], version: 'v1',
    articles: [
      { code: 'R23-ART-001', title: '文件修订全程', category: 'sop', owner: '文控员/审阅人', version: 'v1', status: 'approved', sourcePage: '#document-review',
        points: ['选具体修订和用途 → 隔离上传与真实检疫 → 完整草稿与独立审阅 → 发布与完整权限路径 → 受控读与原请求号恢复', '各阶段按当前岗位权限分别处理'] }, // DocumentReviewWorkspace 办理全程面板/configurationGovernance 原句
      { code: 'R23-ART-002', title: '五段分别核', category: 'faq', owner: '文控员/审阅人', version: 'v1', status: 'approved', sourcePage: '#document-review',
        points: ['上传暂存、检疫通过的修订、独立审阅、发布和当前读取分别核', '本页填写与切换只改本页文件办理草稿，不改设备状态、不改读数、不发布文件、不下发任何业务指标'] }, // DocumentReviewWorkspace ui-hint 原句
      { code: 'R23-ART-003', title: '接续职责', category: 'training', owner: '文控员/审阅人', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['发布一份受控文件并说明适用范围', '原文件修订、批准、成员与阅读任务', '文件与业务ACL相交；上传不等已发布/已读'] }, // roleViews.json ROLE-23 原句
    ],
  },
  // R24 admin：grep 出处 accountAccess/AccountAccessWorkspace.jsx、configurationGovernance/
  'KB-R24': {
    id: 'KB-R24', role: 'ROLE-24', name: '系统管理员岗位知识库',
    domain: 'admin', kind: 'role', status: 'mounted', mountedFrom: ['KB-D11'], version: 'v1',
    articles: [
      { code: 'R24-ART-001', title: '账号权限核对', category: 'sop', owner: '系统管理员', version: 'v1', status: 'approved', sourcePage: '#account-access',
        points: ['先分清真实员工与账号，再核角色/范围/时窗/批准，最后看撤权与原使用复核责任', '查看事项与适用范围后继续核对'] }, // AccountAccessWorkspace 原句
      { code: 'R24-ART-002', title: '办理效力边界', category: 'policy', owner: '系统管理员', version: 'v1', status: 'approved', sourcePage: '#configuration-governance',
        points: ['本页填写与切换只改本页办理草稿，不签发权限、不改账号状态、不读取工资正文、不下发任何业务指标', '编制草稿、核对校验报告、独立审核后办理发布；各阶段按当前岗位权限分别处理'] }, // AccountAccessWorkspace/ConfigurationGovernanceWorkspace ui-hint 原句
      { code: 'R24-ART-003', title: '接续职责', category: 'training', owner: '系统管理员', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['为明确范围配置身份与受控规则', '账号角色、可查看资料与用途、终端和发布版本', '管理员不默认看工资、批准资金或任意改库'] }, // roleViews.json ROLE-24 原句
    ],
  },
  // R25 finance（tone 对齐 roleProfiles.js ROLE-25）：grep 出处 managementOverview/、improvementCases/、priceRiskPlan/
  'KB-R25': {
    id: 'KB-R25', role: 'ROLE-25', name: '厂长/经营管理岗位知识库',
    domain: 'finance', kind: 'role', status: 'mounted', mountedFrom: ['KB-D08', 'KB-C03'], version: 'v1',
    articles: [
      { code: 'R25-ART-001', title: '报表范围边界', category: 'policy', owner: '厂长/经营管理', version: 'v1', status: 'approved', sourcePage: '#management-overview',
        points: ['按业务查看报表范围与可用办理入口；进入相应工作区后重新选择有权资料和输出条件', '看全企指标与跨部门卡点（交付/采购/生产），不直接编辑业务事实'] }, // ManagementOverviewWorkspace ui-hint + roleViews ROLE-25 boundary（2026-12-13 改为最高权限口径）
      { code: 'R25-ART-002', title: '改进闭环边界', category: 'faq', owner: '厂长/经营管理', version: 'v1', status: 'approved', sourcePage: '#improvement-cases',
        points: ['一项改进、一个稳定任务；计划、接责、措施、验证和关闭各自留有据', '措施完成 ≠ 独立验证：「已核对原资料」只是查阅确认，不代表他人已批准；查阅不代独立核准'] }, // ImprovementCasesWorkspace/PriceRiskPlanWorkspace 原句
      { code: 'R25-ART-003', title: '接续职责', category: 'training', owner: '厂长/经营管理', version: 'v1', status: 'draft', sourcePage: '#workbench',
        points: ['从一项风险追到获权真实来源与责任', '统一口径/截止/完整性、责任与实际措施', '看全企指标与跨部门卡点（交付/采购/生产），不直接编辑业务事实'] }, // roleViews.json ROLE-25（2026-12-13 改为最高权限口径）
    ],
  },
};
