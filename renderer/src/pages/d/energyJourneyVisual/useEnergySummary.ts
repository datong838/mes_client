// 能源计量：真库口径（GET page/energy-summary）
// 2026-12-10 Q61：原来写死 5 个计量点与具体读数（表号、期初/本期读数、倍率、吨数）全部删除：
// 库里 energy_meter 只有 1 条 LEGACY_DEFAULT 占位、binding 0 条、老库抄表表也只有 schema 探针，
// 没有任何真实计量点与读数可展示。
import {useEffect, useState} from 'react';

export interface EnergySummary {
  meters: number; legacyMeters: number; bindings: number; activeMeters: number;
  error?: boolean;
}

export function useEnergySummary(): EnergySummary | null {
  const [s, setS] = useState<EnergySummary | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/energy-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        const x = (d && d.summary) || {};
        if (!alive) return;
        setS({
          meters: Number(x.meters) || 0,
          legacyMeters: Number(x.legacyMeters) || 0,
          bindings: Number(x.bindings) || 0,
          activeMeters: Number(x.activeMeters) || 0,
        });
      })
      .catch(() => { if (alive) setS({meters: 0, legacyMeters: 0, bindings: 0, activeMeters: 0, error: true}); });
    return () => { alive = false; };
  }, []);
  return s;
}

export function describeEnergy(s: EnergySummary | null): string {
  if (!s) return '正在读取能源计量口径……';
  if (s.error) return '能源计量口径读取失败：页面不展示任何表号与用量。';
  return `现有数据：表计台账 ${s.meters} 条（其中 LEGACY 占位 ${s.legacyMeters} 条、在用 ${s.activeMeters} 条）、`
    + `表计绑定 ${s.bindings} 条、抄表记录 0 条（库里没有抄表读数表）。`
    + '所以没有真实计量点、读数与分摊可以展示，本页只说明各环节该核对什么。';
}

export const ENERGY_EMPTY_TEXT = '当前没有能源计量记录：表计台账只有 1 条 LEGACY 占位，且没有任何表计绑定与抄表读数。';
