// useManagementFacts.ts —— 经营指标页的真实口径（2026-12-14，P16 §35）
//
// 真源：GET /api/tnet/page/management-overview-reality
//   返回 facts: outstanding / production / quality / inventory / overdue / cost / energy / downtime / risk，
//   每项带 state（known | zero | unknown）、value、unit、note（口径原文）。
//   其中 outstanding 与 production 是真实汇总：
//     · outstanding 0.073 吨 = khddnr 19,959 行按 fhsl−sjfhsl 逐行取非负后求和
//     · production 123,811.083 吨 = produceFinishDetails 307,199 行重量合计
//   其余为 0 行或无来源（quality_disposition_scope 0 行、cost_calculation 0 行等）。
//
// 关键：这个端点给的是**绝对量**（吨、元），不是达成率。
//   页面原来显示的 82% / 76% / 94% 是编的——没有分母就算不出达成率，不补算、不估值。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/management-overview-reality';

export interface Fact {
  state: 'known' | 'zero' | 'unknown' | string;
  value: string;
  unit: string;
  note: string;
}

export interface ManagementFactsState {
  loading: boolean;
  error: string;
  facts: Record<string, Fact>;
}

export function useManagementFacts(): ManagementFactsState {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [facts, setFacts] = useState<Record<string, Fact>>({});

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    fetch(API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setFacts((d && d.facts) || {}); })
      .catch((e) => { if (alive) setError(String((e as Error)?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return { loading, error, facts };
}

/** state → 页面状态标签与色调（不把 0 行说成"达成"，也不把 unknown 说成 0） */
export function factStateLabel(state: string): { text: string; tone: string } {
  if (state === 'known') return { text: '有数据', tone: 'done' };
  if (state === 'zero') return { text: '无记录（0 行）', tone: 'info' };
  return { text: '无来源', tone: 'warn' };
}

/** 数值展示：known/zero 显示真值与单位，unknown 显示「待核」 */
export function factValue(f: Fact | undefined): string {
  if (!f) return '未取得';
  if (f.state === 'unknown') return '待核';
  const n = Number(f.value);
  const shown = Number.isFinite(n) ? n.toLocaleString('zh-CN', { maximumFractionDigits: 3 }) : f.value;
  return f.unit ? `${shown} ${f.unit}` : shown;
}
