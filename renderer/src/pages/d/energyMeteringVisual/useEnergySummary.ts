// useEnergySummary.ts —— N26 · ENE-01 表计与读数
// 只读接真端点 /api/tnet/page/energy-summary（能源计量台账：energy_meter 1 条 LEGACY 占位、
// 绑定 0、在用表 0）、/api/tnet/energy/usage-drafts（0 条）与 /api/tnet/energy-sharing/shares（0 条）。
// 只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface EnergySummaryState {
  loading: boolean;
  error: string;
  meters: number;
  legacyMeters: number;
  bindings: number;
  activeMeters: number;
  usageDrafts: number;
  shares: number;
  note: string;
}

const EMPTY: EnergySummaryState = {
  loading: true,
  error: '',
  meters: 0,
  legacyMeters: 0,
  bindings: 0,
  activeMeters: 0,
  usageDrafts: 0,
  shares: 0,
  note: '',
};

export function describeEnergySummary(s: EnergySummaryState): string {
  if (s.loading) return '正在核能源计量台账真数据…';
  if (s.error) return `能源计量台账读取失败：${s.error}`;
  return `能源计量台账：表计 ${s.meters} 条（LEGACY 占位 ${s.legacyMeters} 条）、绑定 ${s.bindings} 条、在用表 ${s.activeMeters} 条；`
    + `用量草稿 ${s.usageDrafts} 条、分摊 ${s.shares} 条。`;
}

export function useEnergySummary(): EnergySummaryState {
  const [s, setS] = useState<EnergySummaryState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/page/energy-summary'),
      get('/api/tnet/energy/usage-drafts?pageSize=1'),
      get('/api/tnet/energy-sharing/shares'),
    ])
      .then(([a, b, c]: any[]) => {
        if (!alive) return;
        const sm = a?.summary ?? {};
        setS({
          loading: false,
          error: '',
          meters: Number(sm.meters ?? 0),
          legacyMeters: Number(sm.legacyMeters ?? 0),
          bindings: Number(sm.bindings ?? 0),
          activeMeters: Number(sm.activeMeters ?? 0),
          usageDrafts: Number(b?.total ?? 0),
          shares: Number(c?.total ?? 0),
          note: String(a?.note ?? ''),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
