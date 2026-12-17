/**
 * useWorkbenchFacts.ts —— 全站业务数字唯一前端入口（2026-12-13 P10/F33）
 *
 * 消费 `GET /api/tnet/page/workbench-facts`（服务端现算，见 workbench-facts.page.ts）。
 * 规矩：
 *   ① 页面文案里的业务数字一律走本 hook，**禁止再写死**（教训：e96b213/42b15c17 把当时
 *     调研快照誊进 VIEWS/note，数据动态、文案静态，双轨自欺，迷惑性更强）。
 *   ② 取不到就显示「—」，不得回落静态数字。
 *   ③ 会话级缓存：同一浏览器会话只取一次（库级统计，页间共享）。
 *
 * 结构：facts 平铺（含 legacyKinds 子对象，键=去掉 legacy.full. 前缀的老库 kind）。
 */
import { useEffect, useState } from 'react';

/** 递归索引类型：facts['x'] 是 number；facts.legacyKinds['khddnr'] 也是 number。 */
export interface FactsMap {
  [key: string]: number | FactsMap | undefined;
}

export type WorkbenchFacts = FactsMap | null;

export interface WorkbenchFactsState {
  facts: WorkbenchFacts;
  loading: boolean;
  error: string;
}

const CACHE_KEY = 'workbench-facts-v2'; // v2：含 legacyKinds
let inflight: Promise<WorkbenchFactsState> | null = null;

function readCache(): WorkbenchFactsState | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkbenchFactsState;
    if (parsed && parsed.facts) return parsed;
  } catch { /* 缓存坏就重取 */ }
  return null;
}

export function loadWorkbenchFacts(force = false): Promise<WorkbenchFactsState> {
  if (!force) {
    const hit = readCache();
    if (hit) return Promise.resolve(hit);
    if (inflight) return inflight;
  }
  inflight = fetch('/api/tnet/page/workbench-facts', { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((d) => {
      // legacyKinds 挂进 facts，页面统一用 facts.legacyKinds['kind'] 取值
      const merged: FactsMap = { ...(d?.facts ?? {}) };
      if (d?.legacyKinds) merged.legacyKinds = d.legacyKinds as FactsMap;
      const state: WorkbenchFactsState = { facts: merged, loading: false, error: '' };
      try { window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(state)); } catch { /* 存不了就每次取 */ }
      return state;
    })
    .catch((e) => ({ facts: null, loading: false, error: String(e?.message ?? e) }))
    .finally(() => { inflight = null; });
  return inflight;
}

/** React hook：挂载后取一次（会话缓存共享）。 */
export function useWorkbenchFacts(): WorkbenchFactsState {
  const [state, setState] = useState<WorkbenchFactsState>(() => readCache() ?? { facts: null, loading: true, error: '' });
  useEffect(() => {
    let alive = true;
    loadWorkbenchFacts().then((s) => { if (alive) setState(s); });
    return () => { alive = false; };
  }, []);
  return state;
}

const numFmt = (v: number): string => v.toLocaleString('zh-CN');

/** 安全取值：平铺键。 */
export function factOr(facts: WorkbenchFacts, key: string, fmt: (v: number) => string = numFmt): string {
  const v = facts ? facts[key] : undefined;
  return typeof v === 'number' && Number.isFinite(v) ? fmt(v) : '—';
}

/** 安全取值：老库 kind 行数（legacyKinds）。 */
export function legacyOr(facts: WorkbenchFacts, kind: string, fmt: (v: number) => string = numFmt): string {
  const lk = facts?.legacyKinds;
  const v = lk && typeof lk === 'object' ? lk[kind] : undefined;
  return typeof v === 'number' && Number.isFinite(v) ? fmt(v) : '—';
}
