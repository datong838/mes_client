/**
 * 账表合并页当前分段（页内 tab 选中项）。
 *
 * tab 只切内容、不改路由，但顶部主链三段式必须跟着「用户眼前正在看哪本账表」走，
 * 否则点了「现场领料与材料出库」tab，主链还停在进入时的「材料入库台账」。
 * 这里只存一个 path 字符串 + 订阅，不碰路由与业务状态。
 */
let current: string | null = null;
const listeners = new Set<() => void>();

export function subscribeLedgerActive(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLedgerActive(): string | null {
  return current;
}

export function getLedgerActiveServer(): string | null {
  return null;
}

export function setLedgerActive(path: string | null): void {
  if (current === path) return;
  current = path;
  listeners.forEach((listener) => listener());
}
