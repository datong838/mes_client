// 生产余量：老库真实待排余量（2026-12-10 · 10 页接线 W1）
// 本页是「余量重排/关闭/恢复」的设计工作区（试算→独立批准→提交），下方表格与数是**独立案例**。
// 这里只把「老库实际有多少单还挂着余量、最大一单是谁」读出来放在页头说明里，
// 不动案例状态机、不把真实单冒充成当前案例 —— 两者混写会让人以为案例就是那一单。
// 数据来源：GET /api/tnet/production-remainder（11,149 行；注意返回键是 **rows** 不是 items）
import {useEffect, useState} from 'react';

const API = '/api/tnet/production-remainder';

export interface RemainderBacklog {
  loading: boolean;
  total: number;
  topOrderNo: string;
  topProductName: string;
  topRemainder: number | null;
  unit: string;
  error: string;
  // 2026-12-10 Q19：全库口径（后端 summary，不受分页影响）
  // 这些数字才是「老库现在到底有多少待排余量」的唯一出处，页面上的案例数字不能当它用。
  plannedQty: number;
  finishedQty: number;
  remainderQty: number;
  doneOrders: number;
  partialOrders: number;
  notStartedOrders: number;
  planZeroOrders: number;
  dataNote: string;
}

export function useRemainderBacklog(): RemainderBacklog {
  const [s, setS] = useState<RemainderBacklog>({
    loading: true, total: 0, topOrderNo: '', topProductName: '', topRemainder: null, unit: '', error: '',
    plannedQty: 0, finishedQty: 0, remainderQty: 0, doneOrders: 0, partialOrders: 0, notStartedOrders: 0, planZeroOrders: 0, dataNote: '',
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
          topOrderNo: top?.productionOrderNo || '',
          topProductName: top?.productName || '',
          topRemainder: top?.remainderQty === undefined || top?.remainderQty === null ? null : Number(top.remainderQty),
          unit: top?.unit || 'kg',
          error: '',
          plannedQty: Number(d.summary?.plannedQty ?? 0),
          finishedQty: Number(d.summary?.finishedQty ?? 0),
          remainderQty: Number(d.summary?.remainderQty ?? 0),
          doneOrders: Number(d.summary?.done ?? 0),
          partialOrders: Number(d.summary?.partial ?? 0),
          notStartedOrders: Number(d.summary?.notStarted ?? 0),
          planZeroOrders: Number(d.summary?.planZero ?? 0),
          dataNote: String(d.summary?.dataNote ?? ''),
        });
      })
      .catch((e: any) => { if (alive) setS((p) => ({...p, loading: false, error: String(e.message || e)})); });
    return () => { alive = false; };
  }, []);
  return s;
}
