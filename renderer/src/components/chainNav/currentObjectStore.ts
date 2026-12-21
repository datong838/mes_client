/**
 * 当前对象（用户眼前正在看的那条业务对象）。
 *
 * 2026-12-21 第十一轮：用户反复要求「入口把当前对象带过去」。
 * 链导航是工作区级、每段是不同页面——跨页面带对象需要一个全站「当前对象」约定。
 * 这里只存一个「页路径 + 对象键 + 对象值」的轻量记录（不碰路由与业务状态）：
 *   - 页面选中对象时调用 setCurrentObject('/page/quotation', 'customer', '03')；
 *   - ChainNavigationPanel 渲染别的节点 href 时读取：若当前对象键对下游页有意义，
 *     就追加到 href 的 query 上（由下游页自己决定是否消费，读不到也不影响）。
 *
 * 用 sessionStorage 持久化（同 tab 内跨页保留；切页刷新不丢；新 tab 不串）。
 */
export interface CurrentObject {
  page: string; // 来源页（/page/xxx）
  key: string;  // 参数名（customer / docId / order / tab …）
  value: string;
  /** 本对象「能接住」的页面（/page/xxx）→ 该页用的参数名（2026-12-21 第十三轮）。
   *  问「上下游承接对象是不是同一笔数据」：不同下游页对同一笔对象的参数名可能不同
   *  （客户编码在 SAL-02 是 customer=，在 SAL-03 是 customerName=）。只有列进 targets 的页面
   *  才会被追加对应参数，避免向不认识该键的页面乱加 query。 */
  targets?: Record<string, string>;
  /** 个别目标页要用不同的值（如报价单：客户编码给 SAL-01/02，物料编码给 SAL-05 的 docId）。优先级高于 value。 */
  valueByTarget?: Record<string, string>;
}

const STORAGE_KEY = 'mrp.currentObject.v1';

function readStored(): CurrentObject | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    if (v && typeof v.page === 'string' && typeof v.key === 'string' && typeof v.value === 'string') return v;
  } catch { /* 缓存坏当没有 */ }
  return null;
}

let current: CurrentObject | null = readStored();
const listeners = new Set<() => void>();

export function subscribeCurrentObject(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentObject(): CurrentObject | null {
  return current;
}

export function getCurrentObjectServer(): CurrentObject | null {
  return null;
}

/** 页面选中对象时调用：把「当前对象」记下来（同 key 覆盖）。 */
export function setCurrentObject(obj: CurrentObject | null): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (obj) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
      else sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch { /* 忽略 */ }
  current = obj;
  listeners.forEach((l) => l());
}

export function clearCurrentObject(): void {
  setCurrentObject(null);
}

/**
 * 取「当前对象要带给某个下游页」的参数（第十三轮）。
 * - 若当前对象声明了 targets，只有列进 targets 的页面才带（用该页自己的参数名）；
 * - 未声明 targets 时保持旧行为：沿用 key（12 轮口径，向后兼容）。
 * href 形如 `#/page/quotation` 或 `#quotation`（链导航节点 href 两种都可能）。
 */
export function paramForTarget(href: string, obj: CurrentObject | null): { key: string; value: string } | null {
  if (!href || !obj || !obj.key || !obj.value) return null;
  const hash = href.startsWith('#') ? href.slice(1) : href;
  const path = hash.split('?')[0];
  const norm = path.startsWith('/') ? path : `/page/${path}`;
  if (norm === obj.page) return null;
  const mapped = obj.targets ? obj.targets[norm] : undefined;
  if (obj.targets) {
    if (!mapped) return null;
    const value = obj.valueByTarget?.[norm] || obj.value;
    return { key: mapped, value };
  }
  const v = obj.valueByTarget?.[norm] || obj.value;
  return { key: obj.key, value: v };
}

/** 给 href 追加 query 参数（已有 ? 用 & 连接；只追加在 # 之后的 hash 内）。 */
export function appendParam(href: string, p: { key: string; value: string } | null): string {
  if (!href || !p) return href;
  if (!href.includes('#')) return href;
  return href + (href.includes('?') ? '&' : '?') + `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`;
}
