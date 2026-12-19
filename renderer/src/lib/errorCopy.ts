/**
 * H14 · 服务端校验消息 → 业务提示（方案 §3.2 兜底）
 *
 * 为什么要有这一层：服务端校验消息历史上写成 `docId 不能为空`、`idempotencyKey 不能为空（幂等键）`、
 * `payload.action 非法：x` 这类字段名句子；即使源头已改，旧接口/旧版本仍可能回传。页面错误条
 * （mobile 审批/拣货等）直接渲染 message，所以在客户端再兜一层：字段名→页面表单项名、幂等键→提交编号、
 * 非法→不在可选范围内。只做展示翻译，不改 code / 状态码等程序分支字段。
 */

export const IDEMPOTENCY_MESSAGE = '本次提交缺少提交编号，请刷新页面后重试';

interface FieldRule {
  label: string;
  /** 缺该字段时的动词：文本类「请填写」，选择类「请选择」 */
  verb: '请填写' | '请选择';
}

/** 字段名 → 页面上的表单项名（与方案 §2 同表） */
const FIELD_RULES: Record<string, FieldRule> = {
  docId: { label: '要确认的文件', verb: '请选择' },
  shift: { label: '班次', verb: '请选择' },
  area: { label: '区域', verb: '请填写' },
  observer: { label: '观察人', verb: '请填写' },
  observedAt: { label: '观察时间', verb: '请填写' },
  content: { label: '内容', verb: '请填写' },
  riskLevel: { label: '风险等级', verb: '请选择' },
  deviceId: { label: '设备', verb: '请选择' },
  deviceName: { label: '设备名称', verb: '请填写' },
  templateId: { label: '模板', verb: '请选择' },
  format: { label: '输出格式', verb: '请选择' },
  requestedBy: { label: '申请人', verb: '请填写' },
  demandIds: { label: '要转单的需求', verb: '请选择' },
  sourceId: { label: '来源', verb: '请选择' },
  targetSiteId: { label: '目标场地', verb: '请选择' },
  shipmentNo: { label: '发运单号', verb: '请填写' },
  carrierName: { label: '承运商', verb: '请填写' },
  currency: { label: '币种', verb: '请选择' },
  complaintId: { label: '客诉单', verb: '请选择' },
  customerName: { label: '客户名称', verb: '请填写' },
  issue: { label: '问题', verb: '请填写' },
  measure: { label: '措施', verb: '请填写' },
  owner: { label: '责任岗', verb: '请填写' },
  name: { label: '名称', verb: '请填写' },
  accountId: { label: '账号', verb: '请选择' },
  terminalId: { label: '终端', verb: '请选择' },
  profileId: { label: '方案', verb: '请选择' },
  title: { label: '标题', verb: '请填写' },
  expression: { label: '表达式', verb: '请填写' },
  ruleKey: { label: '规则键', verb: '请填写' },
  status: { label: '状态', verb: '请选择' },
  shopId: { label: '门店', verb: '请选择' },
  detail: { label: '详情', verb: '请填写' },
  authorId: { label: '作者', verb: '请选择' },
  conversationId: { label: '会话', verb: '请选择' },
  counts: { label: '盘点数量', verb: '请填写' },
  lineId: { label: '明细行', verb: '请选择' },
  orderIds: { label: '订单', verb: '请选择' },
  supplierIds: { label: '供应商', verb: '请选择' },
  pairs: { label: '匹配项', verb: '请填写' },
  kind: { label: '查询类型', verb: '请选择' },
  factor: { label: '系数', verb: '请填写' },
  roleCode: { label: '岗位编码', verb: '请选择' },
  roleName: { label: '岗位名称', verb: '请填写' },
  orderNo: { label: '订单号', verb: '请填写' },
  toSpec: { label: '目标规格', verb: '请填写' },
  fromSpec: { label: '原规格', verb: '请填写' },
  productCode: { label: '产品编码', verb: '请填写' },
  id: { label: '要操作的记录', verb: '请选择' },
  payload: { label: '提交内容', verb: '请填写' },
};

function labelOf(field: string): FieldRule | null {
  return FIELD_RULES[field] ?? null;
}

/** 把一条服务端校验消息翻成业务提示（纯函数，幂等；不认识的原样返回）。 */
export function toBusinessError(message: string): string {
  const raw = (message ?? '').trim();
  if (!raw) return raw;

  // 1) 幂等键/提交编号相关：重复提交、缺提交编号
  if (/幂等键.*已用于/.test(raw)) return '这次排程发布已经提交过，请勿重复提交';
  if (/幂等键/.test(raw) || /^(idempotencyKey|requestId)\b/.test(raw)) return IDEMPOTENCY_MESSAGE;

  // 2) payload 前缀（审批接口）
  if (/^payload\.id\s*不能为空/.test(raw)) return '缺少要审批的记录';
  if (/^payload\.action\s*非法/.test(raw)) return '审批动作不在可选范围内';
  if (/^payload\s*不能为空/.test(raw)) return '提交内容不能为空';

  // 3) 枚举类：`xxx 非法：…` / `xxx 取值非法：…`
  const badEnum = raw.match(/^([A-Za-z][\w.]*)\s*(?:取值)?非法\s*[：:]/);
  if (badEnum) {
    const rule = labelOf(badEnum[1]);
    return `${rule ? rule.label : '该项'}不在可选范围内`;
  }
  // 业务名开头的枚举句：入库方式/出库类型
  if (/^入库方式/.test(raw)) return '入库方式不在可选范围内（可选：材料采购、材料回收）';
  if (/^出库类型/.test(raw)) return '出库类型不在可选范围内（可选：生产领用、盘亏、报废、转卖、部门领用、部门调拨）';

  // 4) 必填类：`xxx 不能为空`（docId 用方案 §3.1 原句「请先选择要确认的文件」）
  if (/^docId\s*不能为空/.test(raw)) return '请先选择要确认的文件';
  const empty = raw.match(/^([A-Za-z][\w.]+)\s*不能为空/);
  if (empty) {
    const rule = labelOf(empty[1]);
    if (rule) return `${rule.verb}${rule.label}`;
    return '请填写必填项';
  }

  return raw;
}

/** HTTP 状态说明（错误条里不出现英文状态词）。 */
export function httpStatusText(status: number): string {
  if (status === 400) return '提交内容有误';
  if (status === 401) return '登录状态已失效，请重新登录';
  if (status === 403) return '没有权限办理该项';
  if (status === 404) return '相关内容不存在';
  if (status === 409) return '数据状态已变化，请刷新后重试';
  if (status >= 500) return '系统暂时无法处理，请稍后重试';
  return '暂时无法处理';
}
