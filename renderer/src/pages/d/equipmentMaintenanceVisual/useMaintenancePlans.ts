// useMaintenancePlans.ts —— N24 · EQ-02 报障、维修与备件
// 只读接真端点 /api/tnet/equipment/maintenance-plans（老库 100 条保养计划：careDays 有值 18、
// unknown 82）与 /api/tnet/equipment/repairs（维修工单 0 条）与
// /api/tnet/page/equipment-maintenance-reality（orders 1 行全占位 ordersReal 0，备件 0）。
// 只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface PlanRow {
  sbbh: string;
  sbmc: string;
  careDays: number;
  initCareDate: string;
  nextDue: string | null;
  status: string;
}

export interface MaintenancePlansState {
  loading: boolean;
  error: string;
  total: number;
  rows: PlanRow[];
  withCareDays: number;
  unknown: number;
  repairs: number;
  ordersReal: number;
  parts: number;
  available: boolean;
  reason: string;
}

const EMPTY: MaintenancePlansState = {
  loading: true,
  error: '',
  total: 0,
  rows: [],
  withCareDays: 0,
  unknown: 0,
  repairs: 0,
  ordersReal: 0,
  parts: 0,
  available: false,
  reason: '',
};

export function describeMaintenancePlans(s: MaintenancePlansState): string {
  if (s.loading) return '正在核对设备保养计划真数据…';
  if (s.error) return `设备保养计划读取失败：${s.error}`;
  return `保养计划 ${s.total} 条（有保养周期 ${s.withCareDays} 台、周期未知 ${s.unknown} 台）；`
    + `维修工单 ${s.repairs} 条（真实 ${s.ordersReal}）、备件 ${s.parts} 项。`;
}

export function useMaintenancePlans(): MaintenancePlansState {
  const [s, setS] = useState<MaintenancePlansState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/equipment/maintenance-plans?pageSize=6'),
      get('/api/tnet/equipment/repairs?pageSize=1'),
      get('/api/tnet/page/equipment-maintenance-reality'),
    ])
      .then(([a, b, c]: any[]) => {
        if (!alive) return;
        const items = Array.isArray(a?.items) ? a.items : [];
        const cov = a?.careCoverage ?? {};
        const sm = c?.summary ?? {};
        setS({
          loading: false,
          error: '',
          total: Number(a?.total ?? 0),
          rows: items.map((r: any) => ({
            sbbh: String(r?.sbbh ?? ''),
            sbmc: String(r?.sbmc ?? ''),
            careDays: Number(r?.careDays ?? 0),
            initCareDate: String(r?.initCareDate ?? ''),
            nextDue: r?.nextDue === undefined || r?.nextDue === null ? null : String(r.nextDue),
            status: String(r?.status ?? ''),
          })),
          withCareDays: Number(cov.withCareDays ?? 0),
          unknown: Number(cov.unknown ?? 0),
          repairs: Number(b?.total ?? 0),
          ordersReal: Number(sm.ordersReal ?? 0),
          parts: Number(sm.parts ?? 0),
          available: Boolean(c?.available),
          reason: String(c?.reason ?? ''),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
