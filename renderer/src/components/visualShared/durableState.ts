// @ts-nocheck — 视觉稿通用件移植（八十三节）
// 需要「刷新、甚至 dev server 重启后还在」的界面状态，走这一层。
// 与 useWorkspaceState 的区别：那是本次会话内存（切页不丢、刷新即回到初始）；
// 这里的键会写进同一个 sqlite（/api/chat/state 的 workspaceState 键），关掉再开还在。
//
// 判断哪些键该放这里（别把筛选项塞进来）：
//   ① 跨页面、跨角色才能办完的一条链（排程结果 → 采纳 → 评审 → 派工）；
//   ② 客户改过的输入（核对意图那类），刷新后要能接着看；
//   ③ 已经发生过、不能重来的动作标记（已采纳 / 已通报 / 已提交）。
// 只属于当前这屏的选择（看哪天视图、选中第几行）继续用 useWorkspaceState。
import {useCallback, useEffect, useRef, useState} from 'react';

const API_STATE = '/api/chat/state';
const KEY = 'workspaceState';
const LOCAL = 'mes-workspace-state-v1';
const FLUSH_MS = 260;

let cache = null;      // 本机镜像（先服务首屏，再与 sqlite 对齐）
let mode = 'unknown';  // 'sqlite' | 'local'
let timer = null;
let pending = null;

const readLocal = () => {
  try {
    const raw = window.localStorage.getItem(LOCAL);
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
};
const writeLocal = value => {
  try {
    window.localStorage.setItem(LOCAL, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const durableMode = () => mode;
export const readDurable = () => (cache || (cache = readLocal()));

// 打开时先把磁盘上的拉回来；拿不到（静态托管）就继续用本地镜像
let loaded = null;
export function loadDurable() {
  if (loaded) return loaded;
  loaded = (async () => {
    cache = readLocal();
    try {
      const response = await fetch(API_STATE, {cache: 'no-store'});
      if (response.ok) {
        const data = await response.json();
        if (data && data.ok) {
          mode = 'sqlite';
          const remote = data[KEY];
          if (remote && typeof remote === 'object') {
            // 磁盘优先，但本地比磁盘多出来的键（刚改还没写回）要保留
            cache = {...remote, ...cache};
            writeLocal(cache);
          }
          return cache;
        }
      }
    } catch {
      /* 静态托管：正常降级 */
    }
    mode = 'local';
    return cache;
  })();
  return loaded;
}

function flush() {
  timer = null;
  if (!pending) return;
  const payload = {[KEY]: pending};
  pending = null;
  fetch(API_STATE, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  }).catch(() => { /* 接口不可用时只留本地 */ });
}

export function writeDurable(key, value) {
  cache = {...(cache || readLocal()), [key]: value};
  writeLocal(cache);
  pending = cache;
  if (!timer) timer = setTimeout(flush, FLUSH_MS);
}

// 关页面/切后台时尽量把最后一次改动写掉（不保证一定成功，但比丢掉强）
if (typeof window !== 'undefined') {
  const flushNow = () => { if (pending) { clearTimeout(timer); flush(); } };
  window.addEventListener('pagehide', flushNow);
  window.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
}

// 持久化版的 useWorkspaceState：首屏用本地镜像，随后与磁盘对齐；写入按 key 合并、去抖后落盘。
export function useDurableState(key, initialValue) {
  const [value, setValue] = useState(() => {
    const store = readDurable();
    return Object.prototype.hasOwnProperty.call(store, key)
      ? store[key]
      : (typeof initialValue === 'function' ? initialValue() : initialValue);
  });
  const keyRef = useRef(key);
  keyRef.current = key;

  useEffect(() => {
    let alive = true;
    loadDurable().then(store => {
      if (!alive) return;
      if (!Object.prototype.hasOwnProperty.call(store, keyRef.current)) return;
      // 只有磁盘上有值才覆盖；本地刚改过的值已经写进 cache，不会被冲掉
      setValue(prev => (JSON.stringify(prev) === JSON.stringify(store[keyRef.current]) ? prev : store[keyRef.current]));
    });
    return () => { alive = false; };
  }, []);

  const update = useCallback(next => {
    setValue(prev => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      writeDurable(keyRef.current, resolved);
      return resolved;
    });
  }, []);

  return [value, update];
}

// 自检/演示复位用：清掉本机这份持久状态（不动群聊与草案）
export function clearDurable() {
  cache = {};
  writeLocal(cache);
  pending = {};
  if (!timer) timer = setTimeout(flush, FLUSH_MS);
  return true;
}
