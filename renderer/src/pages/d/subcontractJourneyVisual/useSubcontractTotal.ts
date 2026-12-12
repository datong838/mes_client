// 委外旅程页：真库委外单口径（GET page/subcontract-journey 的 total）
import {useEffect, useState} from 'react';

export interface SubcontractTotal { total: number; totalQty: number; error?: boolean }

export function useSubcontractJourneyTotal(): SubcontractTotal | null {
  const [s, setS] = useState<SubcontractTotal | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/subcontract-journey?limit=1', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setS({total: Number(d && d.total) || 0, totalQty: Number(d && d.totalQty) || 0}); })
      .catch(() => { if (alive) setS({total: 0, totalQty: 0, error: true}); });
    return () => { alive = false; };
  }, []);
  return s;
}
