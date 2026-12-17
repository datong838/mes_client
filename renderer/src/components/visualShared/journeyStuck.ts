// @ts-nocheck — 视觉稿移植（九十八节）
// 19 个旅程页的「卡点」配置：每一页的 AI 核对读这一份，一处维护。
//
// 2026-12-10（Q59）：原来每条都写死了编造的单号、人名与吨数（批次号、模具号、客诉号、电表号、
// 检验批号 + 材料名 + 若干人名），那些单号在库里查不到、那些人名在 employee 表 0 命中。
// 现在 scope 只写能查证的真数，state/blocker 只写「有没有记录、缺哪张表」，
// 一律不写具体单据号与人员姓名。
export const journeyStuck = {
  'order-journey': {
    chain: '订单交付链',
    role: '销售跟单',
    scope: '销售订单 31,734 张 / 明细 29,701 行（全部 draft · open）',
    stuck: {name: '分批交付登记', state: '无记录', owner: '销售跟单', blocker: '现有数据没有分批交付与异常登记表，无法定位卡在哪一批', missing: '分批交付与异常登记（先有记录才谈卡点）'},
    next: {name: '补交与结算', owner: '销售跟单 · 财务'},
  },
  'engineering-journey': {
    chain: '工程准备链',
    role: '产品工程师',
    scope: '规格 10,473 行 / 工艺路线版本 16,661 个',
    stuck: {name: '工程变更', state: '无记录', owner: '产品工程师', blocker: '变更计划与变更对象都是 0 条，一次变更都没发起过', missing: '工程变更计划（engineering_change_plan）落地'},
    next: {name: '产品规格定义', owner: '产品工程师'},
  },
  'planning-journey': {
    chain: '生产需求与排程链',
    role: '计划员',
    scope: '排产占用 0 条 / 生产资源 0 个',
    stuck: {name: '排程安排', state: '无记录', owner: '计划员', blocker: '没有任何排产占用与资源占用记录，排程结果无处可读', missing: '排产占用与资源台账'},
    next: {name: '排程安排', owner: '排程员'},
  },
  'production-journey': {
    chain: '生产执行链',
    role: '生产主管',
    scope: '生产工单 39,035 张 / 报工 290,635 条',
    stuck: {name: '执行段落', state: '无记录', owner: '现场班组', blocker: '工单与报工是真的，但「开始—阶段—结束」的执行段落 0 条', missing: '工序执行与完工交接记录'},
    next: {name: '完工检验与交接', owner: '质量负责人'},
  },
  'quality-journey': {
    chain: '来料质量链',
    role: '检验员',
    scope: '检验单 1 张 / 检验结果 0 行',
    stuck: {name: '检验记录', state: '无记录', owner: '检验员', blocker: '现有系统把检验结论记在完工明细 qaState 上，新库 inspection_result 还没承接', missing: '检验结果承接（qaState → inspection_result）'},
    next: {name: '处置与放行', owner: '质量负责人'},
  },
  'quality-exception-journey': {
    chain: '质量异常处置链',
    role: '检验员',
    scope: '质量案件 0 条 / 不合格 0 条',
    stuck: {name: '质量核对', state: '无记录', owner: '检验员', blocker: '质量案件与不合格记录都是 0 条，没有可处置的对象', missing: '质量案件登记（quality_case）'},
    next: {name: '处理意见', owner: '质量负责人'},
  },
  'warehouse-journey': {
    chain: '成品库存与交付链',
    role: '仓管员',
    scope: '收货单 4,610 张 / 材料批次 6,413 个',
    stuck: {name: '库存账', state: '未建账', owner: '仓管员', blocker: '库存余额只有 1 行 LEGACY 占位，实物有、账没有', missing: '库存余额建账（inventory_balance）'},
    next: {name: '拣配与放行', owner: '发货员'},
  },
  'settlement-journey': {
    chain: '销售结算与收款链',
    role: '结算会计',
    scope: '结算单 0 张 / 分摊 0 条',
    stuck: {name: '销售结算', state: '无记录', owner: '结算会计', blocker: '结算单与分摊都是 0 条；现有系统靠账单明细直接开票，几乎不建结算单', missing: '结算单（trade_settlement）落地'},
    next: {name: '发票与收款核销', owner: '出纳'},
  },
  'purchase-journey': {
    chain: '采购到货链',
    role: '采购员',
    scope: '采购订单 4,070 张 / 收货单 4,610 张',
    stuck: {name: '来料检验', state: '无记录', owner: '检验员', blocker: '采购与收货有数据，但来料检验结果 0 行，判定无处可查', missing: '来料检验结果'},
    next: {name: '质量判定与入库', owner: '质量负责人'},
  },
  'subcontract-journey': {
    chain: '委外加工链',
    role: '委外协调',
    scope: '现有加工单 1,296 张 / 本系统委外单 2,029 张',
    stuck: {name: '回收核对', state: '待核对', owner: '委外协调', blocker: '发出与回收有台账，但回收过磅与余料核对没有独立记录', missing: '回收过磅与余料核对单'},
    next: {name: '回收核对与结算', owner: '委外协调'},
  },
  'tooling-journey': {
    chain: '模具交接与维护链',
    role: '模具管理员',
    scope: '模具 10,924 副 / 模具验收 0 条',
    stuck: {name: '模具验收与保管', state: '无记录', owner: '模具管理员', blocker: '模具在册，验收与领用保管记录都是 0 条', missing: '模具验收与保管记录（mold_acceptance / mold_custody_control）'},
    next: {name: '试模与上机', owner: '班组长'},
  },
  'maintenance-journey': {
    chain: '设备维修与复验链',
    role: '维修员',
    scope: '设备 102 台 / 维修工单 1 张',
    stuck: {name: '独立复验', state: '无记录', owner: '维修员', blocker: '只有 1 张维修工单，没有独立复验记录', missing: '维修完成与独立复验结论'},
    next: {name: '独立复验与复产', owner: '复验员'},
  },
  'equipment-fault-journey': {
    chain: '设备故障处理链',
    role: '现场班组长',
    scope: '设备 102 台 / 维修工单 1 张',
    stuck: {name: '现场报障', state: '无记录', owner: '现场班组长', blocker: '停机与派工没有登记表，报障到到场的过程查不到', missing: '故障报障与派工记录'},
    next: {name: '维修处理', owner: '维修员'},
  },
  'energy-journey': {
    chain: '能源读数与用量链',
    role: '能源管理员',
    scope: '电表 1 台 / 表计绑定 0 条',
    stuck: {name: '抄表与读数', state: '无记录', owner: '能源管理员', blocker: '只有 1 台表、没有任何绑定关系，读数无处归属', missing: '表计绑定与抄表读数'},
    next: {name: '用量分摊', owner: '能源管理员'},
  },
  'complaint-journey': {
    chain: '客户问题与整改链',
    role: '客服跟单',
    scope: '质量案件 0 条',
    stuck: {name: '客户反馈', state: '无记录', owner: '客服跟单', blocker: '客诉与质量案件都是 0 条，没有可调查的对象', missing: '客诉登记（quality_case）'},
    next: {name: '质量调查', owner: '质量负责人'},
  },
  'improvement-journey': {
    chain: '经营风险与改进链',
    role: '改进负责人',
    scope: '改进事件 0 条 / 措施 0 条',
    stuck: {name: '改进措施', state: '无记录', owner: '改进负责人', blocker: '改进事件、措施、派工全是 0 条', missing: '改进立项与措施（improvement_event / improvement_measure）'},
    next: {name: '改进措施', owner: '计划负责人'},
  },
  'correction-journey': {
    chain: '生产记录差异链',
    role: '现场班组',
    scope: '更正计划 0 条 / 更正应用 0 条',
    stuck: {name: '发现差异', state: '无记录', owner: '现场班组', blocker: '更正与恢复的契约表全是 0 条，没有一条更正走过流程', missing: '更正计划与应用（business_correction_plan）'},
    next: {name: '原报工记录核对', owner: '生产主管'},
  },
  'document-journey': {
    chain: '文件与知识链',
    role: '文控员',
    scope: '知识库文章 0 篇 / 标签模板版本 53 个',
    stuck: {name: '文件审阅', state: '无记录', owner: '文控员', blocker: '知识库文章与修订版本都是 0 篇，没有可审阅的稿', missing: '知识文章与独立审阅（kb_article / kb_article_revision）'},
    next: {name: '知识发布', owner: '文控员 · 审阅人'},
  },
  'people-journey': {
    chain: '人员与薪资链',
    role: '人事专员',
    scope: '员工 4,030 人（在岗 456，F31 数据治理后口径）/ 工资批次 1 个（LEGACY 占位）',
    stuck: {name: '工资草算', state: '无记录', owner: '人事专员', blocker: '在册人员是真的，但没有一次工资计算；账号与员工也未关联（0/466）', missing: '工资计算批次与账号—员工映射'},
    next: {name: '工资草算', owner: '人事专员'},
  },
};
