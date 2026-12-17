/**
 * loginSession.ts —— 顶栏人员卡片与登录态
 *
 * 2026-12-10（Q58）：**删掉写死的 28 人示例名册**。那份名单在 employee 表里 0 命中，
 * 却决定了登录人、协作群成员与三向交接收件人。现在名册只来自真库：
 *   GET /api/tnet/page/employee-roster  ← employee（4,030：active 456 / left 3,574，F31 治理后口径）+ department
 *
 * 岗位（ROLE-01..25）仍作为「岗位」概念存在，但**与员工没有映射**：
 * user_account 466 行的 employee_id 全部为空、user_role 只有 5 行 ——
 * 所以本模块不按岗位编人名，`staffByRole` 在映射建立前一律返回 null。
 * 登录人只能从真实名册里选；未选之前 person 为空串，顶栏显示「未选择人员」。
 */
export const ENTERPRISE = '张家港旭德铝制品有限公司'; // F28/P3 附注收口：tenant.name 真名（与 whoami/顶栏一致）

export interface StaffPosition {
  id: string;
  code: string;
  name: string;
  department: string;
  /** employment_assignment.assignment_kind（primary / secondary …） */
  kind: string;
  /** 该岗位映射到的 25 角色族；NONE = 无对应视图（不得兜底成别人的视图） */
  roleId?: string;
}

export interface StaffEntry {
  name: string;
  /** 岗位码：映射未建立时为空串（不再编造 ROLE-xx 归属） */
  role: string;
  roleName: string;
  /** 显示用简称：真库只有部门，所以用部门名 */
  short: string;
  dept?: string;
  code?: string;
  /** P11：本人有效任职（employment_assignment）——登录页岗位下拉的唯一可选集合 */
  positions?: StaffPosition[];
}

/* ── 名册（真库） ───────────────────────────────────────────── */
const roster: StaffEntry[] = [];
let rosterState: 'idle' | 'loading' | 'ready' | 'error' = 'idle';
const listeners = new Set<() => void>();
const emit = () => { listeners.forEach((fn) => { try { fn(); } catch { /* 单个订阅者异常不影响其它 */ } }); };

export function subscribeRoster(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function rosterStatus(): string { return rosterState; }
/** 同数组引用：调用方可以一直持有它，加载完成后内容是真实员工 */
export const staff: StaffEntry[] = roster;

interface RosterRow { code?: string; name?: string; department?: string; status?: string; positions?: StaffPosition[] }

export async function loadRoster(keyword = ''): Promise<StaffEntry[]> {
  if (rosterState === 'loading' && !keyword) return roster;
  if (rosterState === 'ready' && !keyword) return roster;
  if (!keyword) { rosterState = 'loading'; emit(); }
  try {
    // 2026-12-12 F11：原来固定 `limit=200` —— 名册只有 200 人，页面却写「在岗 3,460」，
    // 用户在下拉里根本选不到其余 3,260 人。现在按页拉全量（后端上限 1,000/次 + status 过滤）。
    // 搜索（keyword）仍单页返回，够用且不至于每次输入都拉 3,460 条。
    const PAGE = 1000;
    const fetchPage = async (offset: number): Promise<{ rows: RosterRow[]; active: number }> => {
      const usp = new URLSearchParams({ limit: String(PAGE), offset: String(offset) });
      // P11：无论是否搜索，只取在岗（离职人员不得出现在登录名册）
      usp.set('status', 'active');
      if (keyword) usp.set('q', keyword);
      const res = await fetch(`/api/tnet/page/employee-roster?${usp.toString()}`, {headers: {Accept: 'application/json'}});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const body = await res.json();
      return {
        rows: Array.isArray(body?.rows) ? (body.rows as RosterRow[]) : [],
        active: Number(body?.summary?.active ?? 0),
      };
    };

    let rows: RosterRow[] = [];
    if (keyword) {
      rows = (await fetchPage(0)).rows;
    } else {
      // 拉全量在职：拉到的比上限少就说明到头了；最多 8 轮兜底，避免后端异常时空转。
      for (let i = 0; i < 8; i += 1) {
        const page = await fetchPage(i * PAGE);
        rows = rows.concat(page.rows);
        if (page.rows.length < PAGE) break;
        if (page.active > 0 && rows.length >= page.active) break;
      }
    }

    const next: StaffEntry[] = rows.filter((r) => String(r.status ?? 'active') !== 'left').map((r) => ({
      name: String(r.name ?? ''),
      role: '',
      roleName: '',
      short: String(r.department ?? ''),
      dept: String(r.department ?? ''),
      code: String(r.code ?? ''),
      positions: Array.isArray(r.positions) ? r.positions : [],
    })).filter((x) => x.name);
    if (!keyword) { roster.length = 0; roster.push(...next); rosterState = 'ready'; }
    emit();
    return next;
  } catch {
    if (!keyword) { rosterState = 'error'; emit(); }
    return [];
  }
}

export interface LoginState {
  person: string;
  factory: string;
  role: string;
  roleName: string;
  /** P11：员工工号（my-work 精确定位用；同名员工不能靠姓名匹配） */
  employeeCode?: string;
}

// 未选人员时 person 为空串：顶栏显示「未选择人员」，不再默认成某个编造姓名。
export const DEFAULT_LOGIN: LoginState = { person: '', factory: '旭德铝制品', role: '', roleName: '', employeeCode: '' }; // F26/P3：现有数据 site 唯一行（写死的工厂名已清除）

export function staffOf(name: string): StaffEntry | null {
  if (!name) return null;
  return staff.find((item) => item.name === name) ?? null;
}

/** 岗位 → 人：映射未建立（user_account.employee_id 全空）前不返回任何人 */
export function staffByRole(_roleId: string): StaffEntry | null {
  return null;
}

export function roleLabel(roleId: string, roleName: string): string {
  const item = staffByRole(roleId);
  return item ? `${roleName} · ${item.name}` : roleName;
}

const KEY = 'mes-login-v1';

export function readLogin(): LoginState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_LOGIN;
    const value = JSON.parse(raw) as Partial<LoginState> | null;
    if (!value || !value.person) return DEFAULT_LOGIN;
    // 名册还没加载时不能判「查不到人就换人」——否则会把真实姓名替换成默认值。
    if (rosterState === 'ready' && !staffOf(String(value.person))) {
      return { ...DEFAULT_LOGIN, factory: value.factory || DEFAULT_LOGIN.factory, role: value.role || '', roleName: value.roleName || '' };
    }
    return { ...DEFAULT_LOGIN, ...value } as LoginState;
  } catch {
    return DEFAULT_LOGIN;
  }
}

export function writeLogin(login: LoginState): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(login));
  } catch {
    /* 存不了就退化为会话内默认，不阻塞 UI */
  }
  // 同页写入不触发 storage 事件（那是跨 tab 信号）——派发自定义事件让顶栏人员卡即时联动。
  window.dispatchEvent(new CustomEvent('mes-login-changed'));
}

// 显示用：姓名(部门)。查不到人员时原样返回，避免出现 undefined。
export function staffLabel(name: string): string {
  const item = staffOf(name);
  if (!item) return name || '';
  return item.short ? `${item.name}(${item.short})` : item.name;
}

/* ------------------------------------------------------------------ */
/* 组织上下文：经营主体与员工规模改读后端（2026-12-09 · D91-1 第一部分）  */
/* ------------------------------------------------------------------ */
/**
 * 读真实组织上下文：
 *   · 经营主体名 ← /api/auth/whoami（AUTH_MODE=off 时免 token，返回 tenantName）
 *   · 在册员工数 ← /api/tnet/page/peopleJourney（老库员工主档，实测 4,030 人）
 *
 * 名册已在 2026-12-10（Q58）改为读 `page/employee-roster`：28 人写死名单在 employee 表 0 命中，已删除。
 * 岗位（ROLE-01..25）到员工的映射仍未建立（user_account.employee_id 全空），所以不按岗位编人名。
 */
export interface OrgContext { tenantName: string; staffCount: number; ok: boolean }

export async function loadOrgContext(): Promise<OrgContext> {
  const out: OrgContext = {tenantName: ENTERPRISE, staffCount: 0, ok: false};
  // 会话内只取一次：顶栏是全局的，每个页面各取一次会污染「该页有没有业务请求」的验收口径。
  const CACHE = 'mes-org-context-v2';  // v2：在册人数改服务端 employee 口径，旧的 1,026 缓存必须失效
  try {
    const hit = window.sessionStorage.getItem(CACHE);
    if (hit) {
      const c = JSON.parse(hit) as OrgContext;
      if (c && (c.tenantName || c.staffCount)) return {...out, ...c, ok: true};
    }
  } catch { /* 读不到就当没缓存 */ }
  try {
    // 只取 whoami：在册人数由它在服务端按 employee.status='active' 算好（现 456，F31 治理后），
    // 不再借 peopleJourney（那是老库 pubygxx 的 1,026 条岗位记录，口径差 3 倍）。
    const who = await fetch('/api/auth/whoami').then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (who && who.tenantName) { out.tenantName = String(who.tenantName); out.ok = true; }
    if (who && typeof who.staffActive === 'number') { out.staffCount = who.staffActive; out.ok = true; }
    try { window.sessionStorage.setItem(CACHE, JSON.stringify(out)); } catch { /* 存不了就每次取，不阻塞 */ }
  } catch {
    /* 取不到就退回默认值，不阻塞 UI */
  }
  return out;
}
