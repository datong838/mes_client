/**
 * 现场用料 —— 真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/page/shopMaterialUse —— 老库按**物料**汇总的领料用量：
 *   materialCode / usedKg（累计千克）/ ticketCount（领料次数）/ lastUsedAt（最近一次）
 *   实测 **3,347 个物料**。
 *
 * 只能覆盖设计里的「直接领料」一块：老库没有「现场保管交接」表，也没有「现场余料」表，
 * 所以另外两块如实写「来源缺失」。另外这些是**全局按物料**的汇总，
 * 不能说是「本单 SC-2026-026 的领料」——页面里必须写清这一点。
 */
import { useEffect, useState } from 'react';

export interface MaterialUse {
  materialCode: string; usedKg: number; ticketCount: number; lastUsedAt: string;
}

export function useShopMaterialUse() {
  const [rows, setRows] = useState<MaterialUse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/page/shopMaterialUse?pageSize=200')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setRows((d?.items || []) as MaterialUse[]);
        setTotal(Number(d?.total ?? 0));
      })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { rows, total, loading, error };
}
