/**
 * S01 · 全站业务话映射表（人工业务话第一层；与 businessCopy 兜底第二层配套）
 * 依据方案：《全站-业务话映射表与表驱动回归基线-详细技术方案-20261219》§2 映射表本体
 *
 * 硬约束（方案 §2.6）：
 *   1. 只管措辞，不管业务对错；
 *   2. 一词一义（R22）；
 *   3. 加词不加事（不得凭空引入业务事实）。
 *
 * 本模块是「表」，改法分两层：
 *   - 页面源头（D01–D12 逐域套用）：按表逐句改源文案；
 *   - 组件层兜脱（本卡）：ProtoPage eyebrow 等共享组件渲染处统一脱段码。
 */

/** 段码/业务名 书写式判定（方案 §2.1 形态分类） */
export interface DomainCodeForm {
  form: 'segment-slash-name' | 'order-example' | 'bare-segment';
  /** segment-slash-name: 业务名（已去码）；order-example: 原样保留；bare-segment: null（查段名表） */
  output: string | null;
}

/** 单号示例白名单书写式：XD-01-0001 / XD-03-0013 / LINE-01（数字连字符，真实业务单号，方案 §2.1 式② 保留不改） */
const ORDER_EXAMPLE_RE = /^[A-Z]{2,4}-\d{2}-\d{3,}$|^[A-Z]{3,6}-\d{2}(?![-\d])/;

/**
 * 域号节点码形态判定（方案 §2.1：119 种形态收敛为 2 条改法 + 1 条保留）。
 * 「段码 / 业务名」（式①，如 `WH-04 / 发货台账`）→ 只留业务名；
 * 单号示例（式②，如 `XD-01-0001`）→ 原样保留；
 * 裸段码（式③）→ 查段名表换业务名，查不到整句删码留话。
 */
export function resolveDomainCode(raw: string): DomainCodeForm {
  const s = raw.trim();
  // 式② 单号示例：`前缀-数字-数字` 或孤立 `LINE-01` 类（含数字连字符，非段码）
  if (/^[A-Z]{2,4}-\d{2}-\d{3,}$/.test(s)) return { form: 'order-example', output: s };
  // 式① 段码 / 业务名：`WH-04 / 发货台账` → `发货台账`
  const m = s.match(/^[A-Z]{2,4}-\d{2}\s*\/\s*(.+)$/);
  if (m) return { form: 'segment-slash-name', output: m[1].trim() };
  // 式③ 裸段码（中文邻域内的孤立段码）
  if (/^[A-Z]{2,4}-\d{2}$/.test(s)) return { form: 'bare-segment', output: null };
  return { form: 'segment-slash-name', output: s };
}

/**
 * eyebrow（业务编号行）统一脱码（S01 共享组件层）：`WH-04 / 发货台账` → `发货台账`。
 * 纯函数、幂等；单号示例与无码文本原样返回。
 */
export function stripDomainCode(eyebrow: string): string {
  const r = resolveDomainCode(eyebrow);
  if (r.form === 'segment-slash-name' && r.output && r.output !== eyebrow.trim()) return r.output;
  return eyebrow;
}

// ── 方案 §2.2–2.5 映射表本体（一词一义；供 D 卡逐域套用时 import，不自造说法） ──

/** §2.2 表/真表口径 */
export const TABLE_TERMS: Readonly<Record<string, string>> = {
  库里没有字典: '该字典尚未维护',
  真库: '现有系统',
  真表: '现有系统',
  新库: '本系统',
  老库: '现有系统',
  原库: '现有系统',
  旧库: '现有系统',
  六张表全是无记录: '相关记录暂无',
  库里没有读数表: '暂无读数记录',
};

/** §2.3 字段名/原值口径（保留原码不猜义：状态未明（代码 08）） */
export const FIELD_TERMS: Readonly<Record<string, string>> = {
  原值: '开账当时的金额',
  原码: '状态未明（原代码）',
  字段名: '资料项',
  字段值: '取值',
  LEGACY: '旧系统记录',
  兜底值: '默认取值',
};

/** §2.4 空值口径（按语义分三档，不得统一成一个词——E32-④ 粗映射会译错义） */
export const EMPTY_TERMS: Readonly<Record<string, string>> = {
  未取得: '暂无记录',
  未指定: '未关联',
  未填写: '尚未填写',
};

/** §2.5 演示态自曝口径（不自证清白：改边界句，不删事实） */
export const DEMO_TERMS: Readonly<Record<string, string>> = {
  本页只做预览不提交: '本页查看，正式办理在工作区',
  不写回主数据: '本页查看，正式办理在工作区',
  不伪造: '本页查看，正式办理在工作区',
  占位: '暂存行',
};

// ── 方案 §3 表驱动回归基线：禁词表 + 必现词表 ──

/** §3.1 禁词表（DOM 可见文本中不得出现；单号示例白名单见 resolveDomainCode 式②） */
export const BANNED_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: '段号节点码', re: /[A-Z]{2,4}-\d{2}\s*\// },
  { name: '新旧库', re: /新库|老库|原库|旧库|真库|真表/ },
  { name: '表计数', re: /[零一二三四五六七八九十\d]+\s*张表|[零一二三四五六七八九十\d]+\s*条表|表全\s*0|表全是无记录/ },
  { name: '字段原值', re: /原值|原码|状态码|字段名|字段值|LEGACY|兜底值/ },
  { name: '空值裸值', re: /未取得|未指定/ },
  { name: '演示自曝', re: /本页只做预览|不写回主数据|不伪造|仅供演示|示意行/ },
];

/** §3.2 必现词表（业务边界句不得被改掉；扫描命中数不得低于改前） */
export const REQUIRED_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: '成对业务边界-暂收入库', re: /暂收|已入库/ },
  { name: '成对业务边界-免检放行', re: /免检|放行/ },
  { name: '成对业务边界-代销入账', re: /代销|入账/ },
  { name: '业务空态', re: /暂无记录|尚未结账/ },
];

/** S01 · 全站散页 DOM 扫描入口（禁词命中 → 非空数组；空 = 通过） */
export function scanBannedText(text: string): string[] {
  if (!text) return [];
  const hits: string[] = [];
  for (const { name, re } of BANNED_PATTERNS) {
    const m = text.match(re);
    if (m) hits.push(`${name}: ${m[0]}`);
  }
  return hits;
}
