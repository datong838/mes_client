// @ts-nocheck — 视觉稿移植（九十八节）
// 协同对话的存储层：优先写本机 sqlite（dev server 的 /api/chat/state），
// 拿不到接口（静态托管、离线、老 Node）就退回浏览器本地存储。
// 上层只调 load/save/reset，不关心落哪儿；两条路都失败时退化为本次会话内存，页面照常可用。
const API_STATE = '/api/chat/state';
const API_RESET = '/api/chat/reset';
const KEY_MESSAGES = 'mes-chat-messages-v1';
const KEY_HANDOFFS = 'mes-chat-handoffs-v1';

let mode = 'unknown'; // 'sqlite' | 'local'
let timer = null;
let queued = null;

const readJSON = key => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
const writeJSON = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
// 打字中的临时消息不落盘：否则刷新后会永远停在「正在查询……」。
const cleanMessages = messages => {
  const out = {};
  Object.entries(messages || {}).forEach(([group, list]) => {
    if (!Array.isArray(list)) return;
    out[group] = list.filter(item => item && !item.typing);
  });
  return out;
};

export const chatStoreMode = () => mode;

export async function loadChatState() {
  const localHandoffs = readJSON(KEY_HANDOFFS);
  const localMessages = readJSON(KEY_MESSAGES);
  try {
    const response = await fetch(API_STATE, { cache: 'no-store' });
    if (response.ok) {
      const data = await response.json();
      if (data && data.ok) {
        mode = 'sqlite';
        const messages = data.messages || localMessages || null;
        const handoffs = Array.isArray(data.handoffs) ? data.handoffs : Array.isArray(localHandoffs) ? localHandoffs : [];
        return { messages, handoffs, source: 'sqlite', file: data.file || '' };
      }
    }
  } catch {
    /* 接口不存在就是静态托管，正常降级 */
  }
  mode = 'local';
  return { messages: localMessages, handoffs: Array.isArray(localHandoffs) ? localHandoffs : [], source: 'local', file: '' };
}

export function saveChatState({ messages, handoffs }) {
  const payload = { messages: cleanMessages(messages), handoffs: Array.isArray(handoffs) ? handoffs : [] };
  // 浏览器本地永远同步写一份：换浏览器/清缓存后，接口不可用时还有得用。
  writeJSON(KEY_MESSAGES, payload.messages);
  writeJSON(KEY_HANDOFFS, payload.handoffs);
  if (mode !== 'sqlite') return;
  queued = payload;
  if (timer) clearTimeout(timer);
  // 连续输入时合并写，避免每条消息一次 PUT。
  timer = setTimeout(() => {
    timer = null;
    const body = queued;
    queued = null;
    if (!body) return;
    fetch(API_STATE, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {
      mode = 'local';
    });
  }, 250);
}

export async function resetChatState() {
  try {
    window.localStorage.removeItem(KEY_MESSAGES);
    window.localStorage.removeItem(KEY_HANDOFFS);
  } catch {
    /* ignore */
  }
  if (mode === 'sqlite') {
    try {
      await fetch(API_RESET, { method: 'POST' });
    } catch {
      /* ignore */
    }
  }
}
