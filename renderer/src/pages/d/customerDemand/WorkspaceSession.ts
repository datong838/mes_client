// @ts-nocheck — 视觉稿 WorkspaceSession 的本地替代（八十三节移植）
// 视觉稿原版是跨页会话记忆（localStorage 持久化的 reducer 体系）。
// 业务页移植版：会话内 React state 等价替代——API 形状保持一致
// （useWorkspaceState / useWorkspaceReducer / useWorkspaceSnapshot /
//   useWorkspaceNavigationState），刷新即重置，其余行为一致。
import React, { useState, useReducer, useEffect, useCallback } from 'react';

const sessionMap = new Map<string, { value: unknown; listeners: Set<() => void> }>();

function emit(key: string): void {
  sessionMap.get(key)?.listeners.forEach((fn) => fn());
}

export function useWorkspaceState(key: string, initial: unknown): [unknown, (value: unknown | ((prev: unknown) => unknown)) => void] {
  const [state, setState] = useState(() => {
    if (sessionMap.has(key)) return sessionMap.get(key)!.value;
    const init = typeof initial === 'function' ? (initial as () => unknown)() : initial;
    sessionMap.set(key, { value: init, listeners: new Set() });
    return init;
  });
  useEffect(() => {
    const entry = sessionMap.get(key) ?? { value: state, listeners: new Set<() => void>() };
    sessionMap.set(key, entry);
    const notify = () => setState(entry.value);
    entry.listeners.add(notify);
    return () => { entry.listeners.delete(notify); };
  }, [key]);
  const set = useCallback((value: unknown | ((prev: unknown) => unknown)) => {
    const entry = sessionMap.get(key)!;
    entry.value = typeof value === 'function' ? (value as (prev: unknown) => unknown)(entry.value) : value;
    emit(key);
  }, [key]);
  return [state, set];
}

export function useWorkspaceReducer(key: string, reducer: (state: unknown, action: unknown) => unknown, initial: unknown): [unknown, (action: unknown) => void] {
  // 视觉稿语义（WorkspaceSession.jsx 36 行）：initial 是【初始化函数】，
  // useReducer(reducer, null, () => session 有则取无则 initial())。
  // 业务页 shim：会话 Map 有则取，无则调用 initial()。
  const [state, rawDispatch] = useReducer(reducer, null, () => {
    if (sessionMap.has(key)) return sessionMap.get(key)!.value;
    return typeof initial === 'function' ? (initial as () => unknown)() : initial;
  });
  useEffect(() => {
    const entry = sessionMap.get(key) ?? { value: state, listeners: new Set<() => void>() };
    entry.value = state;
    sessionMap.set(key, entry);
  }, [key, state]);
  const dispatch = useCallback((action: unknown) => { rawDispatch(action); }, []);
  return [state, dispatch];
}

export function useWorkspaceSnapshot(key: string): unknown {
  const [snap, setSnap] = useState(() => (sessionMap.get(key)?.value ?? null));
  useEffect(() => {
    const entry = sessionMap.get(key) ?? { value: null, listeners: new Set<() => void>() };
    const notify = () => setSnap(entry.value);
    entry.listeners.add(notify);
    sessionMap.set(key, entry);
    return () => { entry.listeners.delete(notify); };
  }, [key]);
  return snap;
}

export function useWorkspaceNavigationState(): (key: string, value?: unknown) => void {
  // 视觉稿用它做跨页带参导航；移植版：写 hash（无参）+ 忽略参数（降级为普通跳转）
  return useCallback((key: string) => { window.location.hash = `#/${key}`; }, []);
}

/**
 * 播种演示数据（九十七节）：视觉稿 WorkspaceSession 启动时 seedProductionChain 注入
 * pln01~pln07 演示链，页面才有「已发布来源/已排程/已报工」等展示态。
 * 业务系统同样需要与视觉稿一致的初始演示态，故在 App 根部播种一次。
 * put-if-absent 语义：已存在（用户已操作）不覆盖。
 */
export function seedWorkspaceSnapshot(entries: Iterable<[string, unknown]>): void {
  for (const [key, value] of entries) {
    if (!sessionMap.has(key)) sessionMap.set(key, { value, listeners: new Set() });
  }
}

/** 给 seedProductionChain 用的 Map 适配器（视觉稿签名要求 store.has/set）。 */
export function workspaceSeedAdapter(): Map<string, unknown> {
  const backed = new Map<string, unknown>();
  return new Proxy(backed, {
    get(target, prop) {
      if (prop === 'has') return (k: string) => sessionMap.has(k);
      if (prop === 'set') return (k: string, v: unknown) => { seedWorkspaceSnapshot([[k, v]]); return target; };
      if (prop === 'get') return (k: string) => sessionMap.get(k)?.value;
      return Reflect.get(target, prop);
    },
  }) as Map<string, unknown>;
}
