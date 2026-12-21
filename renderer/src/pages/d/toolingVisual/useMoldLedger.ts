// useMoldLedger.ts —— N20 · MOLD-01 模具定义与技术验收
// 只读接真端点 /api/tnet/tooling（模具台账 6,212 副、状态统计）与
// /api/tnet/mold/identity（模具身份 6,212 副，statusMappingMissing=true）。
// 验收、适配、保证版本、寿命事件、保管控制在新库全 0。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface MoldRow {
  id: string;
  moldCode: string;
  moldName: string;
  usageCount: number;
  lastUsedAt: string;
  statusRaw: string;
}

export interface MoldLedgerState {
  loading: boolean;
  error: string;
  total: number;
  stats: { totalMolds: number; pendingHandover: number; overdueMaintenance: number; acceptedToday: number; repairRecords: number } | null;
  rows: MoldRow[];
  note: string;
  identityTotal: number;
  statusMappingMissing: boolean;
}

const EMPTY: MoldLedgerState = {
  loading: true,
  error: '',
  total: 0,
  stats: null,
  rows: [],
  note: '',
  identityTotal: 0,
  statusMappingMissing: false,
};

export function describeMoldLedger(s: MoldLedgerState): string {
  if (s.loading) return '正在核对模具台账…';
  if (s.error) return `模具台账读取失败：${s.error}`;
  return `现有数据模具台账 ${s.total.toLocaleString('zh-CN')} 副（按模具使用记录归集）、模具身份 ${s.identityTotal.toLocaleString('zh-CN')} 副，状态为原始代码、暂未翻译成业务状态；`
    + `技术验收 0、适配 0、保证版本 0、寿命事件 0、保管控制 0（现有数据没有验收与保管记录）。`;
}

export function useMoldLedger(): MoldLedgerState {
  const [s, setS] = useState<MoldLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/tooling?pageSize=6'), get('/api/tnet/mold/identity?pageSize=1')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const sm = a?.stats ?? null;
        const molds = Array.isArray(a?.molds) ? a.molds : [];
        setS({
          loading: false,
          error: '',
          total: Number(a?.total ?? 0),
          stats: sm
            ? {
                totalMolds: Number(sm.totalMolds ?? 0),
                pendingHandover: Number(sm.pendingHandover ?? 0),
                overdueMaintenance: Number(sm.overdueMaintenance ?? 0),
                acceptedToday: Number(sm.acceptedToday ?? 0),
                repairRecords: Number(sm.repairRecords ?? 0),
              }
            : null,
          rows: molds.map((r: any) => ({
            id: String(r?.id ?? ''),
            moldCode: String(r?.moldCode ?? ''),
            moldName: String(r?.moldName ?? ''),
            usageCount: Number(r?.usageCount ?? 0),
            lastUsedAt: String(r?.lastUsedAt ?? ''),
            statusRaw: String(r?.statusRaw ?? ''),
          })),
          note: String(a?.note ?? ''),
          identityTotal: Number(b?.total ?? 0),
          statusMappingMissing: Boolean(b?.statusMappingMissing),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
