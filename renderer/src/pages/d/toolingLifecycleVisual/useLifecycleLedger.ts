// useLifecycleLedger.ts —— N22 · MOLD-03 使用、维修与受控复用
// 只读接真端点 /api/tnet/tooling/lifecycle（模具寿命台账 6,212 副，designLife 未配则
// UNLIMITED，剩余寿命 null）与 /api/tnet/page/tooling-design-life（在用模具 6,329 副，
// 全部 designLifeCounts=null 未录入）。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface LifecycleRow {
  id: string;
  toolingCode: string;
  toolingName: string;
  usedCount: number;
  designLife: number;
  remainingLife: number | null;
  lifeRate: number | null;
  maintenanceCount: number;
  controlledReuse: boolean;
  lastUsedAt: string;
  status: string;
}

export interface LifecycleLedgerState {
  loading: boolean;
  error: string;
  total: number;
  rows: LifecycleRow[];
  note: string;
  designLifeTotal: number;
  designLifeUnrecorded: number;
  designLifeNote: string;
}

const EMPTY: LifecycleLedgerState = {
  loading: true,
  error: '',
  total: 0,
  rows: [],
  note: '',
  designLifeTotal: 0,
  designLifeUnrecorded: 0,
  designLifeNote: '',
};

export function describeLifecycleLedger(s: LifecycleLedgerState): string {
  if (s.loading) return '正在核对现有模具寿命台账…';
  if (s.error) return `模具寿命台账读取失败：${s.error}`;
  return `现有数据模具寿命台账 ${s.total.toLocaleString('zh-CN')} 副（按模具使用记录归集）；在用模具 ${s.designLifeTotal.toLocaleString('zh-CN')} 副，`
    + `设计寿命未录入 ${s.designLifeUnrecorded.toLocaleString('zh-CN')} 副（未录入显示 —，不假装有寿命）。`;
}

export function useLifecycleLedger(): LifecycleLedgerState {
  const [s, setS] = useState<LifecycleLedgerState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/tooling/lifecycle?pageSize=6'), get('/api/tnet/page/tooling-design-life?pageSize=20')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const items = Array.isArray(a?.items) ? a.items : [];
        const dl = Array.isArray(b?.items) ? b.items : [];
        const unrecorded = dl.filter((r: any) => r?.designLifeCounts === null || r?.designLifeCounts === undefined).length;
        setS({
          loading: false,
          error: '',
          total: Number(a?.total ?? 0),
          rows: items.map((r: any) => ({
            id: String(r?.id ?? ''),
            toolingCode: String(r?.toolingCode ?? ''),
            toolingName: String(r?.toolingName ?? ''),
            usedCount: Number(r?.usedCount ?? 0),
            designLife: Number(r?.designLife ?? 0),
            remainingLife: r?.remainingLife === undefined || r?.remainingLife === null ? null : Number(r.remainingLife),
            lifeRate: r?.lifeRate === undefined || r?.lifeRate === null ? null : Number(r.lifeRate),
            maintenanceCount: Number(r?.maintenanceCount ?? 0),
            controlledReuse: Boolean(r?.controlledReuse),
            lastUsedAt: String(r?.lastUsedAt ?? ''),
            status: String(r?.status ?? ''),
          })),
          note: String(a?.note ?? ''),
          designLifeTotal: Number(b?.total ?? 0),
          designLifeUnrecorded: unrecorded,
          designLifeNote: String(b?.note ?? ''),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
