/**
 * 开工前核对 —— 真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/page/shopStartCheck —— 返回 3 个**真实计数项**：
 *   EQ  设备可用  "97/100 台未停用"（pubsbxx）
 *   MOLD 模具在册  "6212 个模具"（mjsyjl）
 *   MAT  物料无停用 "0 个停用物料"（clxx）
 *
 * 页面设计的 3 个核对项是「人员 / 设备 / 材料」，与端点只有 2 项对得上（设备、材料）；
 * **「当班人员」老库没有任何来源**，所以那一项如实写「来源缺失」，不拿别的数凑。
 */
import { useEffect, useState } from 'react';

export interface StartCheckItem { id: string; name: string; status: string; detail: string }

export function useShopStartCheck() {
  const [items, setItems] = useState<StartCheckItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/page/shopStartCheck?pageSize=20')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setItems((d?.items || []) as StartCheckItem[]);
      })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  const by = (id: string) => items.find((x) => x.id === id);
  return { items, by, loading, error };
}
