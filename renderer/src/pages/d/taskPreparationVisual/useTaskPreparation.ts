/**
 * 生产任务准备情况 —— 真实数据（2026-12-10）
 *
 * 两步取数：
 *   1) GET /api/tnet/page/task-preparation?pageSize=1  → 拿一张真实的「待备产」单
 *      （备产 = 有订货量但完工为 0；实测 35 张）
 *   2) GET /api/tnet/page/task-preparation?orderNo=xxx → 该单的三项核对真实计数
 *      资料 = 订单明细行数 + 已排产工艺行数（工艺 0 道 = 还没排产）
 *      设备 = pubsbxx 在用台数 / 总台数
 *      人员 = employee 在职人数
 *
 * 注意：设备与人员是**全局真实计数**，不是这一单的专属占用 —— 老库没有「按单占设备/派人」的表，
 * 所以不要把「100 台在用」说成「本单占 100 台」。
 */
import { useEffect, useState } from 'react';

export interface PrepOrder {
  orderNo: string; plannedQty: number; dueOn: string; overdue: boolean;
}
export interface PrepCheck {
  orderNo: string; orderLines: number; plannedQty: number; dueOn: string;
  routeSteps: number; docReady: boolean;
  equipOn: number; equipAll: number; staffActive: number; note: string;
}

export function useTaskPreparation() {
  const [order, setOrder] = useState<PrepOrder | null>(null);
  const [check, setCheck] = useState<PrepCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    (async () => {
      const r1 = await fetch('/api/tnet/page/task-preparation?pageSize=1');
      if (!r1.ok) throw new Error(`列表 HTTP ${r1.status}`);
      const d1 = await r1.json();
      const first = (d1?.items || [])[0];
      if (!first) { if (alive) { setOrder(null); setCheck(null); } return; }
      const r2 = await fetch(`/api/tnet/page/task-preparation?orderNo=${encodeURIComponent(first.orderNo)}`);
      if (!r2.ok) throw new Error(`核对 HTTP ${r2.status}`);
      const d2 = await r2.json();
      if (alive) { setOrder(first); setCheck(d2); }
    })()
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return { order, check, loading, error };
}
