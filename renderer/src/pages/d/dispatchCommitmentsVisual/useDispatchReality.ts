// useDispatchReality.ts —— 派工承诺的真数底（2026-12-11 Q75）
//
// 页面原来读 dispatchFixtures 的整套合成案例（生产单编号 / 一号挤压机 / 实体模具 / 操作人员甲 /
// 320 千克材料预留 / 现场观察 idle）。真库实测：schedule_assignment / 任务资源分量 / 任务材料分量 /
// 候选 / 材料预约 / 人员工序资格 / 现场观察 全部 0 行 → 没有已发布派工任务可核。
import { useEffect, useState } from 'react';

export interface DispatchReality {
  loading: boolean;
  error: string;
  available: boolean;
  reason: string;
  summary: Record<string, number>;
}

const EMPTY: DispatchReality = { loading: true, error: '', available: false, reason: '', summary: {} };

export function useDispatchReality(): DispatchReality {
  const [s, setS] = useState<DispatchReality>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/dispatch-commitment-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '',
          available: d?.dispatchAvailable === true,
          reason: String(d?.reason || ''),
          summary: d?.summary ?? {},
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
