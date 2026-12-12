/**
 * fetchAllPages —— 把「分页端点」一次取全（2026-12-10）
 *
 * 为什么需要：项目里有一批页面写着 `?page=1&pageSize=200` 然后在前端 slice 翻页，
 * 看起来有翻页，其实只在**前 200 条**里翻（实测：material-requisition 4,328 只翻 200、
 * aux-ledger 4,463、aluminiumPrice 2,931、stock-ledger 418、production/demands 780）。
 *
 * 正确做法是服务端分页 + 筛选下推；但这些页面的筛选都在前端、且总量都在万级以内，
 * 所以先给一个「取全」的公用方法：循环翻页直到取满 total，超上限就**显式报错**，
 * 绝不静默截断（静默截断正是这个项目反复踩的坑）。
 */
// 实测上限：aux-ledger 出库方向 10,218 条，10,000 会误伤；设 20,000 并保留显式报错。
// 超过这个量级不允许前端取全，必须改服务端分页（另立性能卡）。
export const FETCH_ALL_MAX = 20000;

export interface FetchAllOptions {
  pageParam?: string;
  pageSize?: number;
  max?: number;
}

export interface FetchAllResult<T = Record<string, unknown>> {
  items: T[];
  total: number;
}

export async function fetchAllPages<T = Record<string, unknown>>(
  url: string,
  options: FetchAllOptions = {},
): Promise<FetchAllResult<T>> {
  const { pageParam = 'page', pageSize = 200, max = FETCH_ALL_MAX } = options;
  const items: T[] = [];
  let total = 0;
  const maxPages = Math.ceil(max / pageSize) + 1;
  for (let page = 1; page <= maxPages; page += 1) {
    const u = new URL(url, window.location.origin);
    u.searchParams.set(pageParam, String(page));
    u.searchParams.set('pageSize', String(pageSize));
    const res = await fetch(u.toString(), { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json();
    total = Number(body.total ?? 0);
    const batch: T[] = body.items || body.rows || [];
    items.push(...batch);
    if (!batch.length || items.length >= total) break;
  }
  if (total > max) {
    throw new Error(`数据量 ${total} 条超过前端取全上限 ${max}，这个页面必须改服务端分页`);
  }
  return { items, total: total || items.length };
}
