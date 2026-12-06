// @ts-nocheck — 视觉稿通用件移植（九十五节）
// 岗位/工作区「AI 核对张任务卡」的采纳结果留档：一处读写，切页、刷新都不丢。
// 为什么单独一份：旅程页的核对记的是「这条链卡在哪」的核对台账（只留档、不改单据）；
// 这里的卡记的是「本岗/本工作区这一单已采纳并回写业务记录」——语义不同，不能混进同一张表。
// 边界：只记「谁在什么时候采纳/退回了哪一单」，撤销就删这条；不存结论正文（正文仍由剧本生成）。
const PREFIX = 'mes-review-decision-v1:';
// 通用人为处置（非采纳/退回二元）的留档前缀，与采纳决定同区、复位时一起清
const CHOICE_PREFIX = 'mes-review-choice-v1:';

export function readDecision(key) {
  if (!key) return null;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || (value.kind !== 'adopt' && value.kind !== 'reject')) return null;
    return value;
  } catch {
    return null;
  }
}

export function saveDecision(key, decision) {
  if (!key) return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(decision));
  } catch {
    /* 隐私模式等不可写时退化为本次会话内有效 */
  }
}

export function clearDecision(key) {
  if (!key) return;
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

// 供自检/演示复位用：清掉本机全部核对决定
export function clearAllDecisions() {
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && (key.startsWith(PREFIX) || key.startsWith(CHOICE_PREFIX))) keys.push(key);
    }
    keys.forEach(key => window.localStorage.removeItem(key));
    return keys.length;
  } catch {
    return 0;
  }
}

// 通用人为处置留档：有些判断不是「采纳/退回」二元（如对照依据判为仅参考、已交责任岗核对），
// 但同样要按「这件事的唯一身份」建键、切页刷新都不丢。与上面的采纳决定共用同一张表前缀区，
// 复位时一起清，避免演示残留。
export function readChoice(key) {
  if (!key) return null;
  try {
    const raw = window.localStorage.getItem(CHOICE_PREFIX + key);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

export function saveChoice(key, choice) {
  if (!key) return;
  try {
    window.localStorage.setItem(CHOICE_PREFIX + key, JSON.stringify(choice));
  } catch {
    /* 隐私模式等不可写时退化为本次会话内有效 */
  }
}

export function clearChoice(key) {
  if (!key) return;
  try {
    window.localStorage.removeItem(CHOICE_PREFIX + key);
  } catch {
    /* ignore */
  }
}
