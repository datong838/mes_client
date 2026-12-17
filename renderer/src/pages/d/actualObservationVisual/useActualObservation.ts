// useActualObservation.ts —— N19 · SHOP-03 现场观察与交接
// 只读接真端点 /api/tnet/actual-observation（老库 643 组产出观察真数据，
// legacy.full.produceFinishDetails：productCode/processCode/observedKg/observedPcs）
// 与 /api/tnet/actual-observation/list（envelope {code,message,data}：新库现场观察记录 0 条）。
// 只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface ActualObservationRow {
  id: string;
  productCode: string;
  processCode: string;
  observedKg: number;
  observedPcs: number;
  recordCount: number;
  observedAt: string;
}

export interface ActualObservationState {
  loading: boolean;
  error: string;
  total: number;
  rows: ActualObservationRow[];
  source: string;
  listCount: number;
  listLoading: boolean;
}

const EMPTY: ActualObservationState = {
  loading: true,
  error: '',
  total: 0,
  rows: [],
  source: '',
  listCount: 0,
  listLoading: true,
};

export function describeActualObservation(s: ActualObservationState): string {
  if (s.loading) return '正在核对现场产出观察真数据…';
  if (s.error) return `现场产出观察读取失败：${s.error}`;
  return `老库产出观察 ${s.total} 组（${s.source || '老库实时全量明细'}），`
    + `新库现场观察记录 ${s.listLoading ? '读取中…' : `${s.listCount} 条`}；现场观察无记录时本页不展示此类条目。`;
}

export function useActualObservation(): ActualObservationState {
  const [s, setS] = useState<ActualObservationState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([get('/api/tnet/actual-observation?pageSize=6'), get('/api/tnet/actual-observation/list')])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const items = Array.isArray(a?.items) ? a.items : [];
        const list = Array.isArray(b?.data) ? b.data : [];
        setS({
          loading: false,
          error: '',
          total: Number(a?.total ?? 0),
          rows: items.map((r: any) => ({
            id: String(r?.id ?? ''),
            productCode: String(r?.productCode ?? ''),
            processCode: String(r?.processCode ?? ''),
            observedKg: Number(r?.observedKg ?? 0),
            observedPcs: Number(r?.observedPcs ?? 0),
            recordCount: Number(r?.recordCount ?? 0),
            observedAt: String(r?.observedAt ?? ''),
          })),
          source: String(a?.source ?? ''),
          listCount: list.length,
          listLoading: false,
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e), listLoading: false });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
