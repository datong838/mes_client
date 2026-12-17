// useDeviceLedger.ts —— N23 · EQ-01 设备定义、能力与投用
// 只读接真端点 /api/tnet/equipment/devices（设备台账 100 台，sbbh/sbmc/syzt/yxgh/sjgh）
// 与 /api/tnet/page/equipment-care-reality（能力/容量/投用/资格记录全 0，capacityPerHour 全 null）。
// 只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface DeviceRow {
  sbbh: string;
  sbmc: string;
  syzt: string;
  yxgh: number | null;
  sjgh: number | null;
  sbgg: string;
  zzcs: string;
}

export interface DeviceLedgerState {
  loading: boolean;
  error: string;
  total: number;
  rows: DeviceRow[];
  equipments: number;
  equipmentsWithCapacity: number;
  resources: number;
  commissionings: number;
  acceptances: number;
  available: boolean;
  reason: string;
}

const EMPTY: DeviceLedgerState = {
  loading: true,
  error: '',
  total: 0,
  rows: [],
  equipments: 0,
  equipmentsWithCapacity: 0,
  resources: 0,
  commissionings: 0,
  acceptances: 0,
  available: false,
  reason: '',
};

export function describeDeviceLedger(s: DeviceLedgerState): string {
  if (s.loading) return '正在核对设备台账真数据…';
  if (s.error) return `设备台账读取失败：${s.error}`;
  return `设备台账 ${s.total} 台（状态全 active）；设备准备口径 ${s.equipments} 台（含产能 ${s.equipmentsWithCapacity} 台）、`
    + `资源 ${s.resources}、投用 ${s.commissionings}、验收 ${s.acceptances}。`;
}

export function useDeviceLedger(): DeviceLedgerState {
  const [s, setS] = useState<DeviceLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/equipment/devices?pageSize=6'), get('/api/tnet/page/equipment-care-reality')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const items = Array.isArray(a?.items) ? a.items : [];
        const sm = b?.summary ?? {};
        setS({
          loading: false,
          error: '',
          total: Number(a?.total ?? 0),
          rows: items.map((r: any) => ({
            sbbh: String(r?.sbbh ?? ''),
            sbmc: String(r?.sbmc ?? ''),
            syzt: String(r?.syzt ?? ''),
            yxgh: r?.yxgh === undefined || r?.yxgh === null ? null : Number(r.yxgh),
            sjgh: r?.sjgh === undefined || r?.sjgh === null ? null : Number(r.sjgh),
            sbgg: String(r?.sbgg ?? ''),
            zzcs: String(r?.zzcs ?? ''),
          })),
          equipments: Number(sm.equipments ?? 0),
          equipmentsWithCapacity: Number(sm.equipmentsWithCapacity ?? 0),
          resources: Number(sm.resources ?? 0),
          commissionings: Number(sm.commissionings ?? 0),
          acceptances: Number(sm.acceptances ?? 0),
          available: Boolean(b?.available),
          reason: String(b?.reason ?? ''),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
