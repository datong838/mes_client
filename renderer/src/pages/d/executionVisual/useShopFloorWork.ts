// useShopFloorWork.ts —— N17 / SHOP-01 现场执行的「真作业对象」读取 hook
//
// 端点（服务端已就绪，本卡只做前端接线，不改端点、不改数据）：
//   GET /api/tnet/page/shop-floor        ← work_operation 工序级现场作业（69,322 条，status 全 ready）
//   GET /api/tnet/shop-floor/tasks       ← 老库完工按工序聚合任务（643 组，doneQty/stationCode/recordCount）
//
// 纪律（R22/R10）：数据只用于验证功能；无数据时显示真实空态与来源计数，
// 不把本地合成案例（DRILL-*）当现场任务，不补齐成 0 冒充有数据。
import { useEffect, useState } from 'react';

export interface WorkOperationRow {
  id: string;
  orderNo: string;
  itemName: string;
  sequenceNo: number;
  plannedQty: number;
  uom: string | null;
  status: string;
  opCode: string;
  opName: string;
}

export interface ShopFloorTaskRow {
  taskId: string;
  opCardNo: string;
  productCode: string;
  productName: string;
  planQty: number;
  doneQty: number;
  status: string;
  stationCode: string;
  recordCount: number;
}

export interface ShopFloorWorkState {
  loading: boolean;
  error: string;
  operations: WorkOperationRow[];
  operationsTotal: number;
  operationStatuses: string[];
  tasks: ShopFloorTaskRow[];
  tasksTotal: number;
}

const EMPTY: ShopFloorWorkState = {
  loading: true, error: '',
  operations: [], operationsTotal: 0, operationStatuses: [],
  tasks: [], tasksTotal: 0,
};

/** 真作业计数口径：工序作业（work_operation）+ 老库聚合任务（produceFinishDetails）。 */
export function describeShopFloorWork(s: ShopFloorWorkState): string {
  if (s.loading) return '正在核对现场作业与老库任务底数…';
  if (s.error) return `现场作业读取失败：${s.error}`;
  return `现场工序作业 ${Number(s.operationsTotal || 0).toLocaleString('zh-CN')} 道（work_operation）、`
    + `老库按工序聚合任务 ${Number(s.tasksTotal || 0).toLocaleString('zh-CN')} 组可按单核对；`
    + '排产占用与执行四层仍无记录，本页不把工序作业当成已派工占用。';
}

export function useShopFloorWork(pageSize = 20): ShopFloorWorkState {
  const [s, setS] = useState<ShopFloorWorkState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const qs = `?page=1&pageSize=${encodeURIComponent(String(pageSize))}`;
    Promise.all([
      fetch('/api/tnet/page/shop-floor' + qs, { headers: { Accept: 'application/json' } }),
      fetch('/api/tnet/shop-floor/tasks' + qs, { headers: { Accept: 'application/json' } }),
    ])
      .then(async ([ro, rt]) => {
        if (!ro.ok) throw new Error('shop-floor HTTP ' + ro.status);
        if (!rt.ok) throw new Error('shop-floor/tasks HTTP ' + rt.status);
        const [do_, dt] = await Promise.all([ro.json(), rt.json()]);
        if (!alive) return;
        setS({
          loading: false, error: '',
          operations: Array.isArray(do_?.items) ? do_.items : [],
          operationsTotal: Number(do_?.total || 0),
          operationStatuses: Array.isArray(do_?.statuses) ? do_.statuses : [],
          tasks: Array.isArray(dt?.items) ? dt.items : [],
          tasksTotal: Number(dt?.total || 0),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, [pageSize]);
  return s;
}
