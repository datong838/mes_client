// 25 岗位画像：每岗专属视觉身份（J 波）。tone 只能取已有语义类：sales/eng/plan/prod/quality/tooling/procurement/warehouse/finance/people/equipment/doc/admin
// 数据来源：src/domains/roleTaskHome/roleViews.json（唯一权威源）
// - tagline：从各岗 goal 原句提炼
// - metrics：数值取自该岗 tasks 的真实 quantity/status 字段
// - entryNote：取自该岗 boundary 原句（这一步能办什么）
export const roleProfiles = {
  'ROLE-01': {
    tone: 'sales',
    badge: '销',
    tagline: '客户需求 → 可审报价',
    // 口径定义：值由 role.tasks 实时算，不再手写数字。
    // 一条待办在每个维度里只能落一个桶（kind 互斥、stage 互斥），
    // 所以「按对象 2 项」与「按环节 1 项」可以并存——同一张 017 在两个维度里各算一次，
    // 但不会在同一个维度里被数两遍。note 写在数字下面，客户一眼能看到怎么算的。
    metricDefs: [
      {label: '本岗待报价', dimension: 'kind', match: '报价', note: '按业务对象：两张报价单'},
      {label: '等客户回签', dimension: 'stage', match: '等回签', note: '按当前环节：卡在客户那边'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '价格/承诺另批准，不把预测当订单。',
  },
  'ROLE-02': {
    tone: 'sales',
    badge: '跟',
    tagline: '分批交付 → 未完协调',
    // ROLE-02口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '待计划确认', dimension: 'stage', match: '待计划确认', note: '按当前环节：卡在计划'},
      {label: '待仓库拣配', dimension: 'stage', match: '待仓库拣配', note: '按当前环节：卡在仓库'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '不改已出库事实或在产工程版。',
  },
  'ROLE-03': {
    tone: 'sales',
    badge: '审',
    tagline: '审查商业承诺或变更',
    // ROLE-03口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待审报价', dimension: 'kind', match: '报价', note: '按业务对象：两张报价单'},
      {label: '待批准', dimension: 'stage', match: '待批准', note: '按当前环节：卡在批准'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '商业批准不代信用放行或客户工程确认。',
  },
  'ROLE-04': {
    tone: 'eng',
    badge: '工',
    tagline: '规格BOM → 可评审',
    // ROLE-04口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待办规格', dimension: 'kind', match: '产品规格', note: '按业务对象：两份规格'},
      {label: '待客户确认', dimension: 'stage', match: '待客户确认', note: '按当前环节：卡在客户'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '保存草稿不等发布；在制不自动换版。',
  },
  'ROLE-05': {
    tone: 'eng',
    badge: '艺',
    tagline: '评审发布受控工程依据',
    // ROLE-05口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待办工艺', dimension: 'kind', match: '工艺参数', note: '按业务对象：两份参数包'},
      {label: '待发布', dimension: 'stage', match: '待发布', note: '按当前环节：卡在发布'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '发布范围与订单实例偏离分别说明。',
  },
  'ROLE-06': {
    tone: 'plan',
    badge: '计',
    tagline: '需求 → 可执行任务',
    // ROLE-06口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待排产', dimension: 'kind', match: '排产', note: '按业务对象：两份排产'},
      {label: '待齐套', dimension: 'stage', match: '待齐套', note: '按当前环节：卡在缺料'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '仿真不等正式释放，预约不等现场开工。',
  },
  'ROLE-07': {
    tone: 'prod',
    badge: '产',
    tagline: '处理阻断组织合法接力',
    // ROLE-07口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待派工', dimension: 'kind', match: '派工', note: '按业务对象：两份派工'},
      {label: '待交班', dimension: 'stage', match: '待交班', note: '按当前环节：卡在交接'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '不绕质量、期间、真实占用与资格门。',
  },
  'ROLE-08': {
    tone: 'prod',
    badge: '班',
    tagline: '接好本班记录实际执行',
    // ROLE-08口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待派工', dimension: 'kind', match: '派工', note: '按业务对象：两份派工'},
      {label: '待核回执', dimension: 'stage', match: '待核回执', note: '按当前环节：卡在回执'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '本人/代录/实际作业员工分别记录。',
  },
  'ROLE-09': {
    tone: 'prod',
    badge: '操',
    tagline: '完成获权任务实际记录',
    // ROLE-09口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待报工', dimension: 'kind', match: '报工', note: '按业务对象：两份报工'},
      {label: '待完工', dimension: 'stage', match: '待完工', note: '按当前环节：卡在完工'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '结束执行不等报工或解除全部占用。',
  },
  'ROLE-10': {
    tone: 'quality',
    badge: '检',
    tagline: '按固定标准记录原值',
    // ROLE-10口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待检', dimension: 'kind', match: '检验', note: '按业务对象：两份检验'},
      {label: '待定复测', dimension: 'stage', match: '待定复测', note: '按当前环节：卡在复测选择'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '原值、判定、处置和放行各保实际效力。',
  },
  'ROLE-11': {
    tone: 'quality',
    badge: '质',
    tagline: '处理隔离品获准用途',
    // ROLE-11口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待判定', dimension: 'kind', match: '检验', note: '按业务对象：两份检验单'},
      {label: '措施执行中', dimension: 'stage', match: '措施执行中', note: '按当前环节：卡在措施'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '处置数量边界明确，客诉措施不假造完成。',
  },
  'ROLE-12': {
    tone: 'tooling',
    badge: '模',
    tagline: '办好模具交接与核验',
    // ROLE-12口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '待接收', dimension: 'stage', match: '待接收', note: '按当前环节：卡在交班接收'},
      {label: '待下机', dimension: 'stage', match: '待下机', note: '按当前环节：模具寿命到限'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '两腿分别记录，收模不等 ready。',
  },
  'ROLE-13': {
    tone: 'procurement',
    badge: '采',
    tagline: '获批需求 → 可签草稿',
    // ROLE-13口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '待供应商确认', dimension: 'stage', match: '待供应商确认', note: '按当前环节：卡在供应商'},
      {label: '待定标', dimension: 'stage', match: '待定标', note: '按当前环节：卡在比价'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '部分批准不等同草稿子集签发。',
  },
  'ROLE-14': {
    tone: 'procurement',
    badge: '协',
    tagline: '组织委外回收说明余量',
    // ROLE-14口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '待定标', dimension: 'stage', match: '待定标', note: '按当前环节：卡在比价'},
      {label: '催交中', dimension: 'stage', match: '催交中', note: '按当前环节：供应商未到货'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '责任R与未加工P分开，不重复实收/扣料。',
  },
  'ROLE-15': {
    tone: 'warehouse',
    badge: '仓',
    tagline: '接好实物与待确认责任',
    // ROLE-15口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待收货', dimension: 'kind', match: '收货', note: '按业务对象：两批到货'},
      {label: '待复盘', dimension: 'stage', match: '待复盘', note: '按当前环节：账实有差异'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '暂收、确认、价格、质量独立；补绑定不再入库。',
  },
  'ROLE-16': {
    tone: 'warehouse',
    badge: '发',
    tagline: '获准发货 → 真实交付',
    // ROLE-16口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待发货', dimension: 'kind', match: '发货', note: '按业务对象：两批发货'},
      {label: '待放行', dimension: 'stage', match: '待放行', note: '按当前环节：卡在放行'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '通知不扣账，签收不再次出库。',
  },
  'ROLE-17': {
    tone: 'finance',
    badge: '结',
    tagline: '真实来源 → 可追溯结算',
    // ROLE-17口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待结算', dimension: 'kind', match: '结算', note: '按业务对象：两笔结算'},
      {label: '待核量差', dimension: 'stage', match: '待核量差', note: '按当前环节：卡在到货量'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '折让批准不减债；发票登记不造新债。',
  },
  'ROLE-18': {
    tone: 'finance',
    badge: '现',
    tagline: '登记真实款项有界核销',
    // ROLE-18口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '待核销', dimension: 'stage', match: '待核销', note: '按当前环节：钱到了待核销'},
      {label: '待放行', dimension: 'stage', match: '待放行', note: '按当前环节：卡在主管'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '登记不发银行转账；反核销不退款。',
  },
  'ROLE-19': {
    tone: 'finance',
    badge: '本',
    tagline: '核对成本期间受控处理',
    // ROLE-19口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待核成本', dimension: 'kind', match: '成本', note: '按业务对象：两笔成本'},
      {label: '待逐项处理', dimension: 'stage', match: '待逐项处理', note: '按当前环节：结账未清'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '重开保历史且限定授权；未来重算不清真实占用。',
  },
  'ROLE-20': {
    tone: 'people',
    badge: '薪',
    tagline: '真实任职工时 → 获权工资',
    // ROLE-20口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待核薪资', dimension: 'kind', match: '薪资', note: '按业务对象：两份薪资'},
      {label: '待本人确认', dimension: 'stage', match: '待本人确认', note: '按当前环节：卡在员工'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '计薪、批准、实际发放和成功行独立。',
  },
  'ROLE-21': {
    tone: 'equipment',
    badge: '修',
    tagline: '有据维修交独立复验',
    // ROLE-21口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待修设备', dimension: 'kind', match: '设备故障', note: '按业务对象：两台设备'},
      {label: '待复验', dimension: 'stage', match: '待复验', note: '按当前环节：卡在复机验收'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '完修不等恢复资格，恢复不启机或清hold。',
  },
  'ROLE-22': {
    tone: 'equipment',
    badge: '能',
    tagline: '真实读数 → 可解释分摊',
    // ROLE-22口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待复核', dimension: 'kind', match: '抄表', note: '按业务对象：两处表计'},
      {label: '待说明', dimension: 'stage', match: '待说明', note: '按当前环节：分摊异常待解释'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '换表不改旧示数；预测不冒实测。',
  },
  'ROLE-23': {
    tone: 'doc',
    badge: '文',
    tagline: '发布受控文件说明范围',
    // ROLE-23口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待审文件', dimension: 'kind', match: '文件', note: '按业务对象：两份文件'},
      {label: '待发布', dimension: 'stage', match: '待发布', note: '按当前环节：卡在发布'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '文件与业务ACL相交；上传不等已发布/已读。',
  },
  'ROLE-24': {
    tone: 'admin',
    badge: '管',
    tagline: '范围 → 受控规则',
    // ROLE-24口径：值由 role.tasks 实时算，同一维度内互斥；note 写在数字下面说明怎么算。
    metricDefs: [
      {label: '本岗待同步配置', dimension: 'kind', match: '配置', note: '按业务对象：两处终端配置'},
      {label: '待批准', dimension: 'stage', match: '待批准', note: '按当前环节：卡在范围批准'},
      {label: '当前待办', dimension: 'total', note: '按待办动作：手上要办的件数'},
    ],
    entryNote: '管理员不默认看工资、批准资金或任意改库。',
  },
  'ROLE-25': {
    tone: 'finance',
    badge: '营',
    tagline: '风险 → 来源与责任',
    // 2026-12-13 用户令：「企业管理」= 最高权限管理岗（总经理/董事长级）。
    // 指标卡不再用 role.tasks 维度（tasks 全空 → 三张卡恒「—」、且「两项改进」是写死口径），
    // 改由 `page/role-workbench-summary` 的 metrics 供真数（未交无排产 / 采购未收满 / 全厂近90天报工），
    // 与 `ai/role-facts.ts` 的 ROLE-25 分支同源同口径。
    metricDefs: [],
    entryNote: '看全厂经营面卡点：交付欠量、采购欠料、现场报工三域，逐单可核到来源与责任。',
  },
  'ROLE-26': {
    tone: 'admin',
    badge: '运',
    tagline: '功能 → 页面与业务',
    // 2026-12-18 用户令：「系统运维管理」= 系统占位账号（老 MES 的系统账号）使用，
    // 能看全站功能、页面与业务；指标卡改由 `page/role-workbench-summary` 的 ROLE-26 分支给真数
    // （在岗人员 / 岗位目录 / 组织部门），不编业务单据。
    metricDefs: [],
    entryNote: '可查看全站功能、页面与业务工作区；查看不等于办理，批准与签字仍归各责任岗。',
  },
};
