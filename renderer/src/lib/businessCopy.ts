/**
 * 面向业务人员的页面文案净化（2026-12-18）
 *
 * 背景：原型里很多备注/提示直接带了接口路径、数据表名、英文字段和状态码，
 * 业务同事看不懂，也不该看到。这里统一把这类技术痕迹翻成业务说法：
 *   1. 接口地址、请求方法、参数、UUID 直接去掉（不展示系统实现细节）；
 *   2. 状态码用统一中文标签（confirmed → 已确认、draft → 草稿 等）；
 *   3. 数据表/字段名尽量换成业务名词，换不了的不把英文标识留在正文；
 *   4. 常见开发用语换成人话（服务端 → 系统、落库 → 生效、真口径 → 实际数据）。
 *
 * 纪律：只翻译展示文字，不改任何业务数据、不改组件状态；原文仍保留在源码里，
 * 便于开发核对，业务页面只呈现业务说法。
 */

const CJK = /[\u4e00-\u9fff]/;

const PHRASES: Array<[RegExp | string, string]> = [
  // 整句/来源脚注（最长优先由 SORTED_PHRASES 保证）
  ['只读核对，不写任何业务状态', '仅供查看，不会修改任何业务数据'],
  ['只做只读核对', '只做核对'],
  ['只读核对', '仅供参考'],
  ['真数据', '实际数据'],
  ['底表', '业务记录'],
  ['原请求', '原提交'],
  ['真单', '业务单据'],
  ['状态≠完成', '尚未办结'],
  ['单据信息原值', '单据原始信息'],
  ['读办理入口', '读取内容'],
  ['不写任何业务状态', '不会修改任何业务数据'],
  ['不写业务状态', '不会修改业务数据'],
  ['不写库、不补工序', '不会修改数据、不会补工序'],
  ['不写库', '不修改数据'],
  ['写库', '修改数据'],
  // 落库语义细分（H02 方案 3.2 注）：长词先吃，单独「落库」保留「生效」兼容既有页
  ['尚未落库', '尚未生成正式记录'],
  ['待落库', '待生成正式记录'],
  ['落库后', '生成正式记录后'],
  ['落库', '生效'],
  ['服务端业务：', '业务核对：'],
  ['服务端读取：', '数据核对：'],
  ['服务端读取', '系统显示'],
  ['服务端', '系统'],
  ['真口径底数', '实际数量'],
  ['真口径', '实际数据'],
  ['底数', '数量'],
  ['浏览器本地快照', '本页临时记录'],
  ['本机工作会话', '本页临时记录'],
  ['本机会话', '本页临时记录'],
  ['本地会话', '本页临时记录'],
  ['本地快照', '本页临时记录'],
  ['快照', '记录'],
  ['字段', '信息'],
  ['读写端点', '读写入口'],
  ['写端点', '写入入口'],
  ['端点', '办理入口'],
  ['真表', '业务记录'],
  ['真源', '数据来源'],
  ['派生视图', '汇总数据'],
  ['任务本体', '协同任务'],
  ['兜底层', '补充核对'],
  ['悬单', '未完成单据'],
  ['同源', '同一来源'],
  ['口径与来源', '数据说明'],
  ['口径', '规则'],
  ['降级使用', '继续使用'],
  ['降级', '降级使用'],
  ['入参', '填写内容'],
  ['挂载', '接入'],
  ['未建表', '尚无记录'],
  ['未挂 HTTP', '暂未开放'],
  ['空体校验', '内容校验'],
  // 本机/本地、系统实现术语 → 业务说法
  ['只做本机对照', '只在本页对照'],
  ['本机对照', '本页对照'],
  ['本机暂存', '本页暂存'],
  ['只存本机', '只保存在本页'],
  ['本机文件', '电脑上的文件'],
  ['本机清单', '本页清单'],
  ['本机', '本页'],
  ['数据库权限', '系统管理权限'],
  ['数据库正文', '系统底层数据'],
  ['数据库', '系统资料'],
  ['后端未提供接口', '暂未开放'],
  ['后端未提供', '暂未开放'],
  ['后端当前只提供', '当前只支持'],
  ['后端已标注', '系统已标注'],
  ['后端', '系统'],
  ['前端工作区', '对应工作区'],
  ['前端', '页面'],
  ['上游密钥', '外部密钥'],
  ['上游', '来源'],
  ['同一个事务里', '同一次操作中'],
  ['同一次事务写入', '同一次提交写入'],
  ['一次事务写入', '同一次提交写入'],
  ['同事务', '同步'],
  ['库存事务', '库存流水'],
  ['事务', '操作'],
  ['幂等键', '提交编号'],
  ['幂等', '防重复'],
  ['兜底部门', '默认部门'],
  ['兜底', '默认'],
  ['检索索引', '检索目录'],
  ['索引代次', '目录版本'],
  ['索引', '目录'],
  ['版本 CAS', '版本核对'],
  ['CAS', '版本核对'],
  ['不是实时行情接口', '不是实时行情'],
  ['未提供再评估写入接口', '暂未开放再评估'],
  ['只提供退役记录查询接口', '只支持查看退役记录'],
  ['接口规则备注', '规则备注'],
  ['（后端原文）', ''],
  ['后端原文', '系统说明'],
  ['LEGACY_DEFAULT_uom', '默认单位'],
  ['LEGACY_DEFAULT', '默认'],
  ['LEGACY 兜底', '旧数据默认'],
  ['LEGACY', '旧数据'],
  ['未收到回执时', '未收到办理结果时'],
  ['未收到回执', '未收到办理结果'],
  ['查询原回执', '查询原办理结果'],
  ['查询原转单未知回执', '查询原转单办理结果'],
  ['原回执未知', '原办理结果未知'],
  ['原回执未达', '原办理结果未返回'],
  ['回执未知', '办理结果未知'],
  ['真实回执', '真实办理结果'],
  ['生成回执', '生成办理结果'],
  ['业务回执', '业务办理结果'],
  ['接口', '办理入口'],
  // H02 方案 3.2：漏词与错拼补录（长整句在前，独立短词在后——排序兜底见 SORTED_PHRASES）
  ['只读真库', '仅查看现有业务数据'],
  ['真库行数', '现有记录条数'],
  ['真库缺项', '现有记录的缺项'],
  ['真库', '现有业务数据'],
  ['真读数', '实际数据'],
  ['库内读数', '现有数据'],
  ['库内真实', '现有记录的'],
  ['库内', '现有记录'],
  ['写入入口内容校验 400', '写入入口内容校验未通过'],
  ['无写入服务', '暂未开放办理'],
  ['写入服务', '办理能力'],
  ['暂存表', '暂存清单'],
  // 「写入入口」仅在非「内容校验」语境下单用替换（方案 3.2：单用 → 办理入口；
  // 负向前瞻保证 toBusinessCopy 幂等——已替换文本二次调用不再变化，方案 §6 验收点）
  [/写入入口(?!内容校验)/, '办理入口'],
];

const TABLE_NAMES: Record<string, string> = {
  production_source_origin: '生产来源记录',
  production_source_release: '来源发布记录',
  production_source_draft: '来源草稿',
  production_order: '生产单',
  production_report: '报工记录',
  labor_entry: '报工记录',
  quality_case: '客诉案件',
  quality_case_measure: '案件措施',
  quality_case_response_fact: '响应记录',
  quality_effectiveness_check: '效果验证',
  quality_disposition_decision: '处置决定',
  payroll_run: '工资批次',
  payroll_line: '工资明细',
  payroll_adjustment: '工资调整',
  energy_meter: '电表台账',
  energy_reading: '抄表记录',
  energy_allocation_run: '分摊批次',
  energy_allocation_line: '分摊明细',
  service_contract: '服务合同',
  service_delivery: '服务交付',
  service_module: '服务模块',
  model_quota_account: '额度账户',
  inspection_result: '检验结果',
  equipment_downtime: '设备停机',
  maintenance_order: '维保工单',
  business_partner: '业务伙伴',
  legal_entity: '法人主体',
  user_account: '用户账号',
  user_role: '用户角色',
  access_role_revision: '权限角色版本',
  access_role_rule: '权限角色规则',
  access_role_assignment: '权限分配记录',
  authorization_delegation: '授权委托记录',
  emergency_access_grant: '紧急授权记录',
  report_definition: '报表定义',
  report_dataset: '报表数据集',
  report_data_snapshot: '报表数据记录',
  report_control_state: '报表状态',
  report_execution_binding: '报表执行绑定',
  report_definition_revision: '报表版本',
  schedule_assignment: '排程任务',
  document_revision: '文件版本',
  knowledge_task: '知识待审任务',
  kb_article: '知识文章',
  kb_acl_binding: '知识权限绑定',
  material_requisition: '领料单',
  material_conversion_batch: '物料转换批次',
  expense_document: '费用单据',
  fund_plan: '资金计划',
  trade_settlement: '贸易结算',
  payment_use_scope: '付款用途范围',
  cash_account_opening: '现金期初',
  quality_disposition_scope: '处置范围',
  stock_count: '盘点单',
  bom_revision_id: '物料清单版本',
  sequence_no: '顺序号',
  care_days: '保养间隔',
  rule_draft: '规则草稿',
  rule_binding: '规则绑定',
  document_revision_id: '文件版本编号',
};

const CAMEL_NAMES: Record<string, string> = {
  kWh: 'kWh',
  qaState: '质检状态',
  produceFinishDetails: '完工明细',
  knowledgeTask: '知识待审任务',
  knowledgeScope: '知识范围',
  productionOrders: '生产单数',
  productionSources: '生产来源',
  sourceOrigins: '来源记录',
  sourceKind: '来源类型',
  sourceId: '来源编号',
  sourceTitle: '来源名称',
  sourceHref: '来源去向',
  scheduleDrafts: '排程草案',
  scheduleBoard: '排程台',
  schedulePlan: '排班计划',
  employeeRoster: '员工名册',
  unreportedWorkers: '未报工人员',
  businessPartner: '业务伙伴',
  customerEnabled: '启用客户数',
  legalEntity: '法人主体',
  tempMjxx: '模具信息导入',
  wlGyStore: '型材库存记录',
  monthlyTickets: '月度工单数',
  responseMinutes: '响应时长',
  employeeStation: '在岗记录',
  docFileDetails: '文档明细',
  fileState: '文件状态',
  derivedChecks: '派生检查',
  ruleBindings: '规则绑定',
  ruleDraft: '规则草稿',
  ruleKey: '规则键',
  careDays: '保养间隔',
  getedQuantity: '已覆盖数量',
  cjAlPrice: '铝锭价格记录',
  outDoRkDetails: '外协入库明细',
  outDoCkDetails: '外协出库明细',
  allocationAvailable: '可分摊',
  qualificationAvailable: '资格可用',
  materialConversion: '物料转换',
  stocktake: '盘点',
  payrollSettlement: '工资结算',
  payrollCalculation: '工资核算',
  expenseReview: '费用复核',
  energyAllocation: '能源分摊',
  customerService: '客户服务',
};

const ENUM_LABELS: Record<string, string> = {
  confirmed: '已确认',
  unconfirmed: '未确认',
  pending: '待处理',
  queued: '排队中',
  submitted: '已提交',
  scheduled: '已排期',
  reviewing: '评审中',
  approved: '已批准',
  rejected: '已驳回',
  accepted: '已接收',
  dispatched: '已派工',
  in_progress: '办理中',
  blocked: '受阻',
  done: '已完成',
  completed: '已完成',
  closed: '已关闭',
  draft: '草稿',
  missing: '未取得',
  unreleased: '未发布',
  degraded: '备用显示',
  active: '启用中',
  inactive: '停用',
  published: '已发布',
  released: '已发布',
  retired: '已退役',
  failed: '失败',
  success: '正常',
  ok: '正常',
  error: '异常',
  building: '编制中',
  sealed: '已封存',
  deny: '无权',
  allow: '允许',
  idle: '空闲',
  unknown: '未知',
  warn: '待处理',
  wait: '待处理',
  info: '工作提醒',
  true: '是',
  false: '否',
  null: '—',
  undefined: '—',
  NaN: '—',
  SQL: '',
  HTTP: '',
  JSON: '',
  PATCH: '',
  POST: '',
  PUT: '',
  DELETE: '',
  GET: '',
  API: '',
  ID: '编号',
  id: '编号',
};

const ENUM_RE =
  /\b(confirmed|unconfirmed|pending|queued|submitted|scheduled|reviewing|approved|rejected|accepted|dispatched|in_progress|blocked|done|completed|closed|draft|missing|unreleased|degraded|active|inactive|published|released|retired|failed|success|ok|error|warn|wait|info|true|false|null|undefined|NaN|SQL|HTTP|JSON|PATCH|POST|PUT|DELETE|GET|API|building|sealed|deny|allow|idle|unknown)\b/g;

/** 中文文案里残留的孤立英文标识：单位保留，其余按技术噪声去掉（常见词先翻中文）。 */
const LOWER_KEEP = new Set(['kg', 'g', 'mm', 'cm', 'km', 'kwh', 'kw', 'kva', 'mpa', 'ma', 'mah', 'min', 'ml', 'ton', 't', 'pcs', 'vs', 'l']);
const LOWER_MAP: Record<string, string> = {
  status: '状态',
  code: '代号',
  kind: '类型',
  idle: '空闲',
  date: '日期',
  days: '天数',
  type: '类型',
  items: '明细',
  total: '合计',
  rows: '行数',
  error: '异常',
  ok: '正常',
  draft: '草稿',
  sealed: '已封存',
  building: '编制中',
  live: '当前生效',
  batch: '批次',
  job: '任务',
  seal: '封存',
  default: '默认',
  legacy: '旧数据',
  mock: '示例',
  mockdata: '示例数据',
  sample: '示例',
  text: '文字',
  label: '标签',
  value: '数值',
  data: '数据',
  query: '查询',
  limit: '上限',
  offset: '偏移',
  count: '数量',
  list: '清单',
  detail: '明细',
  summary: '汇总',
  result: '结果',
  real: '实际',
  true: '是',
  false: '否',
  unknown: '未知',
  null: '—',
  // H02 方案 3.3：服务端 note 常见英文标识的业务名（hr-design 等 *.page.ts 中英混写）
  worker: '员工',
  employees: '员工',
};

function cleanPunctuation(s: string): string {
  return s
    .replace(/（\s*）/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/（\s*[·,，、;；:：]\s*/g, '（')
    .replace(/\s*[·,，、;；:：]\s*）/g, '）')
    .replace(/\(\s*[·,，、;；:：]\s*/g, '(')
    .replace(/\s*[·,，、;；:：]\s*\)/g, ')')
    .replace(/([：:])\s*[·,，、;；]\s*/g, '$1')
    .replace(/\s*·\s*(?:·\s*)+/g, ' · ')
    .replace(/、{2,}/g, '、')
    .replace(/，{2,}/g, '，')
    .replace(/\.(?=[\u4e00-\u9fff])/g, '')
    .replace(/·\s*(?=[，。；、！？)）])/g, '')
    .replace(/\s+([，。；：、！？）)])/g, '$1')
    .replace(/([（(])\s+/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[：:·,，、;；]+/, '')
    .replace(/[·,，、;；：]+$/, '');
}

// H02 方案 3.1：词条按源串长度降序（最长优先），长的整句先命中，短词不再吞并长词边界。
// 仅影响「哪个词条先尝试匹配」；替换语义见 replacePhrases（单遍扫描）。
const SORTED_PHRASES: Array<[RegExp | string, string]> = [...PHRASES].sort(
  (a, b) => phraseSourceLength(b[0]) - phraseSourceLength(a[0]),
);

function phraseSourceLength(from: RegExp | string): number {
  return typeof from === 'string' ? from.length : String(from.source).length;
}

/**
 * H02 方案 3.1：单遍替换——按位置从左到右扫描，每个位置只尝试「最长优先」的词条，
 * 命中后跳到替换产物末尾（替换结果不再参与本轮匹配），避免：
 *   ① 短词先命中吃掉长词边界（「读写端点」→「读 + 写入入口」病句）；
 *   ② 替换产物被后续词条二次加工（「真库（真库）」「防重复防重」叠字）。
 */
function replacePhrases(s: string): string {
  let out = '';
  let i = 0;
  while (i < s.length) {
    let matched = false;
    // SORTED_PHRASES 已按长度降序：第一个命中的就是该位置的最长词条
    for (const [from, to] of SORTED_PHRASES) {
      if (typeof from === 'string') {
        if (s.startsWith(from, i)) {
          out += to;
          i += from.length;
          matched = true;
          break;
        }
      } else {
        const m = from.exec(s.slice(i));
        if (m && m.index === 0) {
          out += to;
          i += m[0].length;
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      out += s[i];
      i += 1;
    }
  }
  return out;
}

/** 把一段展示文案转成业务人员看得懂的说法（纯函数，幂等）。 */
export function toBusinessCopy(input: string): string {
  if (!input) return input;
  let s = input;

  // 1) 来源脚注（含接口路径）→ 统一业务说明
  if (/\/api\//.test(s) && /来源/.test(s)) {
    return '以上为当前业务数据，仅供查看，不会修改任何业务数据。';
  }

  // 2) 接口路径、请求方法、查询参数、UUID、资源路径
  s = s.replace(/(?:GET|POST|PATCH|PUT|DELETE)\s+\/api\/[\w\-/?=&.%]+/g, '');
  s = s.replace(/\/api\/[\w\-/?=&.%]+/g, '');
  s = s.replace(/\bpage\/[\w\-/]+/g, '');
  s = s.replace(/\b[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)+\b/g, '');
  s = s.replace(/\?[a-zA-Z]+=[\w\-]+/g, '');
  s = s.replace(/[\w-]+=[\w-]+/g, '');
  s = s.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '');
  s = s.replace(/表\s*[（(](\d[\d,]*)\s*行[）)]/g, '记录（$1 条）');
  s = s.replace(/[（(](\d[\d,]*)\s*行[）)]/g, '（$1 条）');
  // 2b) “已 dispatched” → 直接给中文，避免出现“已已派工”
  s = s.replace(
    /已\s*(confirmed|dispatched|approved|submitted|published|released|done|completed|closed|retired|verified|accepted|settled|calculated)\b/g,
    (_m, token) => ENUM_LABELS[token] ?? token,
  );

  // 3) 固定业务短语（H02 方案 3.1：最长优先 + 单遍替换，替换产物不再参与本轮匹配）
  s = replacePhrases(s);

  // 3b) 表名通配（如 xxx_*）与英文 ID → 业务说法
  s = s.replace(/\b[a-z][a-z0-9_]*\*/g, (token) => {
    if (token.startsWith('report_output')) return '报表输出记录';
    if (token.startsWith('debt_valuation')) return '债务估值记录';
    if (token.startsWith('quality_exemption')) return '免检依据记录';
    return '相关记录';
  });
  s = s.replace(/\bID\b/g, '编号');
  // H02 方案 3.3 残句防护（前置）：token 紧邻「来自/为/是/用/按」等介词时，先按已知映射翻成业务名
  //（payrollRun→现有工资记录、worker→员工），映射不认识的给「现有系统记录」，
  // 不留「来自；」式残句。必须在驼峰/孤立英文删除规则之前执行。
  s = s.replace(/((?:来自|为|是|用|按)\s*)([a-z][a-zA-Z0-9_]*)(?=\s*[；;，,])/g, (_m, prep, token) => {
    if (token === 'payrollRun') return `来自现有工资记录`;
    if (token === 'worker') return `来自员工`;
    const known = CAMEL_NAMES[token] ?? TABLE_NAMES[token] ?? LOWER_MAP[token.toLowerCase()] ?? '';
    return known ? `${prep.trimEnd()}${known}` : `${prep.trimEnd()}现有系统记录`;
  });
  // 4) 数据表名 → 业务名词；未知表名直接去掉，不留英文标识
  s = s.replace(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g, (token) => TABLE_NAMES[token] ?? '');
  // 5) 驼峰字段/表名 → 业务名词；未知的直接去掉（保留 kWh 这类单位）
  s = s.replace(/\b[a-z]+(?:[A-Z][a-z0-9]*)+\b/g, (token) => {
    if (CAMEL_NAMES[token]) return CAMEL_NAMES[token];
    if (/^(?:kWh|mAh|mm|cm|km|kg)$/.test(token)) return token;
    return '';
  });

  // 6) 状态码/英文枚举 → 中文
  s = s.replace(ENUM_RE, (token) => {
    if (token in ENUM_LABELS) return ENUM_LABELS[token];
    const lower = token.toLowerCase();
    return lower in ENUM_LABELS ? ENUM_LABELS[lower] : token;
  });

  // 6b) 中文语境里残留的孤立英文词：常见词翻中文，其余技术噪声直接去掉（单位保留）
  // S-4（G003 2026-12-21）：单据行键形态 [a-z]{2,8}:[A-Za-z0-9#-]+ 先摘出（占位符），
  // 孤立 token 清洗后再放回——行键保留（khdd:2024080018#1）、蛇形表名照删（equipment_acceptance）。
  const docKeys: string[] = [];
  s = s.replace(/[a-z]{2,8}:[A-Za-z0-9#-]+/g, (docKey) => {
    docKeys.push(docKey);
    return `\u0001${docKeys.length - 1}\u0001`;
  });
  s = s.replace(/\b[a-z][a-z0-9]+\b/g, (token) => {
    if (LOWER_KEEP.has(token) || /^v\d+$/.test(token)) return token;
    if (token in LOWER_MAP) return LOWER_MAP[token];
    if (token in ENUM_LABELS) return ENUM_LABELS[token];
    return '';
  });
  s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => docKeys[Number(i)] ?? '');
  // 6c) H02 方案 3.2：数字状态码不在正文露出（400 → 未通过；写入 N 行 → 登记 N 条）
  s = s.replace(/内容校验\s*400/g, '内容校验未通过');
  s = s.replace(/校验\s*400(?![\d])/g, '校验未通过');
  s = s.replace(/(?<![\d.,%])400(?![\d.,%])/g, '未通过');
  s = s.replace(/写入\s*(\d+)\s*行/g, '登记 $1 条');
  s = s.replace(/未通过\s+([^\s])/g, '未通过$1');

  // 7) 去重括号里的同义中文（“已确认（已确认）” → “已确认”）并清理标点
  s = s.replace(/业务记录(?=[\u4e00-\u9fff]{2,8}记录)/g, '');
  s = s.replace(/([\u4e00-\u9fff]{2,6})（\1）/g, '$1');
  s = s.replace(/([\u4e00-\u9fff]{2,6})\(\1\)/g, '$1');
  s = cleanPunctuation(s);
  return s;
}

/** 文本里是否含用户不该看到的技术痕迹（供验收脚本复用）。 */
export function hasTechnicalResidue(text: string): boolean {
  if (!text) return false;
  return (
    /\/api\//.test(text) ||
    /\bpage\/[\w-]+/.test(text) ||
    /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/.test(text) ||
    /\b[a-z]+(?:[A-Z][a-z0-9]*)+\b/.test(text.replace(/\bkWh\b/g, '')) ||
    /\b(?:confirmed|pending|approved|dispatched|in_progress|unreleased|degraded|warn|wait)\b/.test(text)
  );
}

/** 判断一个元素是否属于业务正文区域（排除代码块等）。 */
function isExcludedParent(parent: Element | null): boolean {
  if (!parent) return true;
  const tag = parent.tagName;
  return tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'NOSCRIPT';
}

/**
 * 在页面渲染后统一净化业务正文里的展示文字（只改文字，不碰结构、状态与事件）。
 * 对异步加载的内容、切页、切页签都通过 MutationObserver 持续生效。
 */
export function installBusinessCopy(scope: () => ParentNode | null = () => document.body): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  let scheduled = 0;
  let observer: MutationObserver | null = null;

  const cleanTextNode = (node: Text) => {
    const parent = node.parentElement;
    if (!parent || isExcludedParent(parent)) return;
    // X05：带 data-copy-skip="1" 的祖先节点不做兜底净化（索引页标题/示例说明等，避免被剥成破折号）
    if (parent.closest('[data-copy-skip="1"]')) return;
    const raw = node.nodeValue || '';
    if (!raw.trim()) return;
    if (!CJK.test(raw) && !/[a-z]/i.test(raw) && !/[\d]/.test(raw)) return;
    const next = toBusinessCopy(raw);
    if (next !== raw) {
      node.nodeValue = next;
    }
  };

  const process = () => {
    scheduled = 0;
    const root = scope() || document.body;
    if (!root) return;
    if (observer) observer.disconnect();
    try {
      // 1) 去掉技术明细块（JSON 原文 / 代码清单）
      root.querySelectorAll('pre').forEach((pre) => {
        const t = pre.textContent || '';
        if (!t.trim()) return;
        if (/[{}[\]]/.test(t) || /"(?:id|status|rows|value)"\s*:/.test(t) || /\/api\//.test(t)) {
          (pre as HTMLElement).style.display = 'none';
        } else {
          const next = toBusinessCopy(t);
          if (next !== t) pre.textContent = next;
        }
      });
      root.querySelectorAll('code').forEach((code) => {
        const t = code.textContent || '';
        if (!t.trim()) return;
        const next = toBusinessCopy(t);
        if (next !== t) code.textContent = next;
        if (!next.trim()) (code as HTMLElement).style.display = 'none';
      });
      // 2) 文本节点统一净化
      const walker = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      const list: Text[] = [];
      while ((n = walker.nextNode())) {
        if (n.nodeType === Node.TEXT_NODE) list.push(n as Text);
      }
      for (const t of list) cleanTextNode(t);
      // 3) 去掉净化后留下的空标点前缀/多余分隔（针对列表项、表格单元等）
      root.querySelectorAll('p, li, small, dd, td, span, div').forEach((el) => {
        if (el.children.length > 2) return;
        if (el.closest('pre, code, textarea')) return;
        const first = el.firstChild;
        if (!first || first.nodeType !== Node.TEXT_NODE) return;
        const cleaned = (first.nodeValue || '').replace(/^[ \t]*[：:·,，、;；]+[ \t]*/, '');
        if (cleaned !== first.nodeValue) first.nodeValue = cleaned;
      });
    } finally {
      if (observer) {
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    }
  };

  const schedule = () => {
    if (scheduled) return;
    scheduled = window.requestAnimationFrame(process);
  };

  observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  schedule();
  return () => {
    if (scheduled) window.cancelAnimationFrame(scheduled);
    observer?.disconnect();
  };
}
