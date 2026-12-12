// 采购任务路线：老库真实采购任务（2026-12-10 · 10 页接线 W2）
// GET /api/tnet/purchase-task-route → { tasks[], molds[] }；tasks 是真实采购任务（50 条/页，total 见接口）
import {useEffect, useState} from 'react';

const API = '/api/tnet/purchase-task-route';

export interface PurchaseRouteReal {
  loading: boolean;
  taskCount: number;
  topTaskNo: string;
  topStatus: string;
  topRemark: string;
  error: string;
}

export function usePurchaseTaskReal(): PurchaseRouteReal {
  const [s, setS] = useState<PurchaseRouteReal>({loading: true, taskCount: 0, topTaskNo: '', topStatus: '', topRemark: '', error: ''});
  useEffect(() => {
    let alive = true;
    fetch(`${API}?pageSize=50`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        const ts = d.tasks || [];
        const top = ts[0] || null;
        setS({
          loading: false,
          // 接口没有给 total（只返回 molds/tasks）→ 不能把「本页 50 条」说成「老库共 50 条」
          taskCount: d.total === undefined || d.total === null ? -1 : Number(d.total),
          topTaskNo: top?.taskId || '',
          topStatus: top?.status || '',
          topRemark: top?.remark || '',
          error: '',
        });
      })
      .catch((e: any) => { if (alive) setS((p) => ({...p, loading: false, error: String(e.message || e)})); });
    return () => { alive = false; };
  }, []);
  return s;
}
