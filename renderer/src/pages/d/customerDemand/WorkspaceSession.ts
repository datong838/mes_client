// @ts-nocheck — 视觉稿 WorkspaceSession 的本地替代（八十三节移植）
// 视觉稿原版是跨页会话记忆（localStorage 持久化的 reducer 体系）。
// 业务页移植版：会话内 React state 等价替代——API 形状保持一致
// （useWorkspaceState / useWorkspaceReducer / useWorkspaceSnapshot /
//   useWorkspaceNavigationState），刷新即重置，其余行为一致。
import React, { useState, useReducer, useEffect, useCallback } from 'react';

const sessionMap = new Map<string, { value: unknown; listeners: Set<() => void> }>();
// 只读快照的订阅者：视觉稿用 React context，值一变所有 consumer 重渲染；
// 这里用独立订阅表复现，避免快照页为不存在的 key 写入 null（会污染 owner 页初始态）。
const snapshotListeners = new Map<string, Set<() => void>>();

function emit(key: string): void {
  sessionMap.get(key)?.listeners.forEach((fn) => fn());
  snapshotListeners.get(key)?.forEach((fn) => fn());
}

export function useWorkspaceState(key: string, initial: unknown): [unknown, (value: unknown | ((prev: unknown) => unknown)) => void] {
  const [state, setState] = useState(() => {
    // null 是「跨页传值已消费」的哨兵，不是有效初始态；owner 页必须回落到 initial。
    const stored = sessionMap.get(key)?.value;
    if (stored != null) return stored;
    const init = typeof initial === 'function' ? (initial as () => unknown)() : initial;
    sessionMap.set(key, { value: init, listeners: new Set() });
    return init;
  });
  useEffect(() => {
    const entry = sessionMap.get(key) ?? { value: state, listeners: new Set<() => void>() };
    sessionMap.set(key, entry);
    emit(key);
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
    const stored = sessionMap.get(key)?.value;
    if (stored != null) return stored;
    return typeof initial === 'function' ? (initial as () => unknown)() : initial;
  });
  useEffect(() => {
    const entry = sessionMap.get(key) ?? { value: state, listeners: new Set<() => void>() };
    entry.value = state;
    sessionMap.set(key, entry);
    emit(key);
  }, [key, state]);
  const dispatch = useCallback((action: unknown) => { rawDispatch(action); }, []);
  return [state, dispatch];
}

export function useWorkspaceSnapshot(key: string): unknown {
  // 视觉稿（WorkspaceSession.jsx 43 行）只读不写：绝不因为读取就播种 null。
  const [snap, setSnap] = useState(() => sessionMap.get(key)?.value ?? null);
  useEffect(() => {
    const notify = () => setSnap(sessionMap.get(key)?.value ?? null);
    const listeners = snapshotListeners.get(key) ?? new Set<() => void>();
    listeners.add(notify);
    snapshotListeners.set(key, listeners);
    notify();
    return () => {
      listeners.delete(notify);
      if (!listeners.size) snapshotListeners.delete(key);
    };
  }, [key]);
  return snap;
}

export function useWorkspaceNavigationState(): (key: string, value?: unknown) => void {
  // 视觉稿（WorkspaceSession.jsx 19 行）只写会话值，不改 hash；跳转由调用方的 <a href> 负责。
  // 旧移植版写成 window.location.hash 且忽略 value，导致清标志时误跳、跨页带参丢失。
  return useCallback((key: string, value?: unknown) => {
    const entry = sessionMap.get(key) ?? { value: undefined as unknown, listeners: new Set<() => void>() };
    entry.value = value;
    sessionMap.set(key, entry);
    emit(key);
  }, []);
}

// 2026-12-11 Q78：原来这里导出 seedWorkspaceSnapshot / workspaceSeedAdapter，只服务于 App 启动时的
// seedProductionChain 合成链播种。播种已整体下线（禁止静态演示数据），这两个导出一并删除。
