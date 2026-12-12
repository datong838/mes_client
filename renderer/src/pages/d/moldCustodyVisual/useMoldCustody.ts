/**
 * 模具交接 —— 真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/mold-custody —— 老库 modelInOut **169 张交接单**
 *   字段：docNo / moldCode / moldModel / profileName / customerName / supplierName
 *         reason / category / sentAt / handoverAt / finishedAt / status / maker / receiver / isOpen
 *
 * **先说清这张表是什么**：它是**外协模具进出**记录（发外协厂改模/维修再回厂），
 * 不是「车间领用→归还」的保管台账。设计里的三环节（发出 / 接收 / 归还）能对上真实时间点：
 *   发出 = sentAt、交接 = handoverAt、完成回厂 = finishedAt（status IN）。
 * 老库没有的：模具累计使用次数、库位（A 区 3 号架）、人员姓名（只有人员编码）。
 */
import { useEffect, useState } from 'react';

export interface MoldDoc {
  id: string; docNo: string; moldCode: string; moldModel: string;
  profileName: string; customerName: string; supplierName: string;
  reason: string; category: string;
  sentAt: string; handoverAt: string; finishedAt: string;
  status: string; maker: string; receiver: string; isOpen: boolean;
}

export function useMoldCustody() {
  const [docs, setDocs] = useState<MoldDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/mold-custody?pageSize=200')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => { if (alive) setDocs((d?.items || []) as MoldDoc[]); })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { docs, loading, error };
}
