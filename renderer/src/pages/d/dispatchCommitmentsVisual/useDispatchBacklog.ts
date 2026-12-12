// 派工承诺：老库真实派工分布（2026-12-10 · 10 页接线 W1）
// 本页是「派工分解/资源预约/材料预留」的设计工作区，表格是**独立案例**。
// 这里只把老库实际的派工承诺规模读出来放进页头说明，不动案例状态机。
// 数据来源：GET /api/tnet/dispatch-commitments（71 条，字段 dispatchNo/resourceName/quantity/unit/operator/status）
// 端点自带 note：「老库无派工承诺表；按工序…」——这句话必须在页面上看得见，不能只存在响应体里。
import {useEffect, useState} from 'react';

const API = '/api/tnet/dispatch-commitments';

export interface DispatchBacklog {
  loading: boolean;
  total: number;
  topNo: string;
  topResource: string;
  topQty: number | null;
  unit: string;
  note: string;
  error: string;
}

export function useDispatchBacklog(): DispatchBacklog {
  const [s, setS] = useState<DispatchBacklog>({
    loading: true, total: 0, topNo: '', topResource: '', topQty: null, unit: '', note: '', error: '',
  });
  useEffect(() => {
    let alive = true;
    fetch(`${API}?pageSize=1`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        const top = (d.items || d.rows || [])[0] || null;
        setS({
          loading: false,
          total: Number(d.total || 0),
          topNo: top?.dispatchNo || '',
          topResource: top?.resourceName || '',
          topQty: top?.quantity === undefined || top?.quantity === null ? null : Number(top.quantity),
          unit: top?.unit || 'kg',
          note: d.note || '',
          error: '',
        });
      })
      .catch((e: any) => { if (alive) setS((p) => ({...p, loading: false, error: String(e.message || e)})); });
    return () => { alive = false; };
  }, []);
  return s;
}
