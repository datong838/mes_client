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
