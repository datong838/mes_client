/**
 * 状态码翻译（2026-12-05）
 *
 * 背景：189 页里有大量 `状态 {row.status}` 直出，后端给的是 `draft` / `pending` /
 * `in_progress` 这类码。人看不懂，也不该让车间去猜 draft 是什么意思。
 *
 * 纪律：
 *   1. 值里已经含中文 → 原样返回（后端已经给了中文标签，别二次翻译）；
 *   2. 命中词典 → 翻成中文；
 *   3. 不在词典里 → 原样返回（宁可显示码，也不猜一个像中文的错意思）；
 *   4. 大小写不敏感，`In_Progress` / `in-progress` 都归一到 `in_progress`。
 *
 * 为什么用「通用词典」而不是每页写一张表：状态码在 60 多个页面里重复出现，
 * 每个页面各写一张 4 行表的结果就是同义词在不同页面翻成不同的词（已发生过）。
 */

// ── C1 状态字典（2026-12-21 拍板总表：老系统客户端内嵌 SQL case 原文逆向，三窗体互证）──
// 数字码按字段域分表（khdd zt 02=作废 与 mjzt 02=排产 同码不同义，不能混一张通用表）。
export const KHDD_ZT_LABELS: Record<string, string> = {
  '01': '待确认', '02': '作废', '03': '挂起', '04': '已交付', '05': '已确认', '06': '待发货',
};
export const MJZT_LABELS: Record<string, string> = {
  '01': '待试模验收', '02': '排产', '03': '已报废', '08': '申请报废', '13': '试样', '14': '正常使用',
};
export const CGZT_LABELS: Record<string, string> = {
  '01': '已审核', '02': '待审核', '03': '暂停', '04': '关闭',
};
export const QASTATE_LABELS: Record<string, string> = {
  '0': '合格', '1': '待返工', '2': '报废',
};
export const JZZT_LABELS: Record<string, string> = {
  '01': '未记账', '02': '已记账',
};
export const ISTATE_LABELS: Record<string, string> = {
  '01': '进行中', '02': '已完成',
};
/** 按字段域取数字码标签：未命中返回 null（页面兜底「状态待核（原值 X）」） */
export function domainStatusLabel(dict: Record<string, string>, code: string | null | undefined): string | null {
  const v = (code ?? '').trim();
  if (!v) return '未登记状态';
  return dict[v] ?? null;
}

const LABELS: Record<string, string> = {
  // 通用流程
  draft: '草稿',
  new: '新建',
  pending: '待处理',
  queued: '排队中',
  submitted: '已提交',
  approved: '已通过',
  rejected: '已驳回',
  accepted: '已接收',
  confirmed: '已确认',
  verified: '已验证',
  generated: '已生成',
  done: '已完成',
  completed: '已完成',
  closed: '已关闭',
  open: '进行中',
  active: '启用',
  inactive: '停用',
  enabled: '启用',
  disabled: '停用',
  cancelled: '已取消',
  canceled: '已取消',
  failed: '失败',
  success: '成功',
  // 执行中
  running: '执行中',
  in_progress: '进行中',
  processing: '处理中',
  measuring: '测量中',
  receiving: '收货中',
  received: '已收货',
  dispatched: '已发出',
  quoted: '已报价',
  adopted: '已采纳',
  answered: '已答复',
  // 发布 / 归档 / 主数据
  published: '已发布',
  released: '已发布',
  archived: '已归档',
  staged: '已暂存',
  validating: '校验中',
  applied: '已应用',
  retired: '已退役',
  obsolete: '已作废',
  settled: '已结算',
  calculated: '已计算',
  // 设备 / 就绪度
  online: '在线',
  offline: '离线',
  maintenance: '维护中',
  ready: '就绪',
  partial: '部分',
  blocked: '阻塞',
  unknown: '未知',
  no_data: '无数据',
  suspended: '已挂起',
  expired: '已过期',
};

const CJK = /[\u4e00-\u9fff]/;

/** 状态码 → 中文；含中文原样返回，不在词典里原样返回（不猜）。 */
export function statusLabel(value: unknown): string {
  if (value === null || value === undefined) return '';
  const raw = String(value).trim();
  if (!raw) return '';
  if (CJK.test(raw)) return raw;
  const key = raw.toLowerCase().replace(/[\s-]+/g, '_');
  return LABELS[key] ?? raw;
}

/** 词典键集合，供测试与排查用。 */
export const STATUS_KEYS: ReadonlyArray<string> = Object.keys(LABELS);
