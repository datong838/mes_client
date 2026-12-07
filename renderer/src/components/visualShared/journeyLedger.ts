// @ts-nocheck — 视觉稿移植（九十八节）
// 旅程页 AI 核对的「采纳台账」：一处存、跨页读、刷新不丢。
// 为什么要它：核对块原来把「已采纳」存在组件内 state 里——切页就没了、刷新就更没了，
// 而文案写的是「只记在核对台账」。既然说了有台账，就得真有，而且能查、能撤销。
// 边界：台账只记「谁在什么时候核对了哪条链的哪一段、采纳了什么建议」，
//       不产生放行、不改单据、不下指令；撤销只删这一条留档，不回滚任何业务状态。
const KEY = 'mes-journey-review-ledger-v1';
const EVENT = 'mes-journey-review-ledger';
const LIMIT = 40;

// 隐私模式 / 存储被禁用时不能炸，退化成内存台账（本次会话内有效）
let memory = [];

export function readLedger() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return memory;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(item => item && item.id && item.route);
  } catch {
    return memory;
  }
}

function writeLedger(list) {
  memory = list;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* 不可写时只留内存 */
  }
  try {
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* ignore */
  }
}

export function subscribeLedger(handler) {
  window.addEventListener(EVENT, handler);
  // 其他标签页改了同一份台账时也同步（演示时常开两个窗口对照）
  const onStorage = event => { if (event.key === KEY) handler(); };
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener('storage', onStorage);
  };
}

// 每一页的「当前核对记录」只有一条：同一页再采纳就是更新这条（时间刷新、标记为再次核对），
// 不做多条堆积——否则台账会变成同一件事的拷贝墙。
export function adoptReview(entry) {
  const list = readLedger();
  const index = list.findIndex(item => item.route === entry.route);
  const record = {
    id: index >= 0 ? list[index].id : `jr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    route: entry.route,
    chain: entry.chain || '',
    step: entry.step || '',
    state: entry.state || '',
    scope: entry.scope || '',
    owner: entry.owner || '',
    nextName: entry.nextName || '',
    nextOwner: entry.nextOwner || '',
    by: entry.by || '',
    prompt: entry.prompt || '',
    edited: !!entry.edited,
    repeat: index >= 0,
    at: new Date().toISOString(),
  };
  const next = index >= 0
    ? [record, ...list.filter((_, i) => i !== index)]
    : [record, ...list];
  writeLedger(next.slice(0, LIMIT));
  return record;
}

export function revokeReview(id) {
  const list = readLedger();
  const next = list.filter(item => item.id !== id);
  writeLedger(next);
  return next;
}

export function findReview(route) {
  return readLedger().find(item => item.route === route) || null;
}

// 台账里显示本机时间（ISO 直接切片会按 UTC 显示，踩过一次）
export function ledgerTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = value => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
