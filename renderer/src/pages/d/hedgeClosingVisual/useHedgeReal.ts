// 套保平仓：老库真实铝价与平仓登记（2026-12-10 · 10 页接线 W2）
// GET /api/tnet/page/hedgeClosing → { prices[](date/topPrice/downPrice), latest, closings[], note }
// 注意：返回键是 prices / latest / closings，不是 items
import {useEffect, useState} from 'react';

const API = '/api/tnet/page/hedgeClosing';

export interface HedgeReal {
  loading: boolean;
  priceCount: number;
  latestDate: string;
  latestTop: number | null;
  latestDown: number | null;
  closeCount: number;
  note: string;
  error: string;
}

export function useHedgeReal(): HedgeReal {
  const [s, setS] = useState<HedgeReal>({
    loading: true, priceCount: 0, latestDate: '', latestTop: null, latestDown: null, closeCount: 0, note: '', error: '',
  });
  useEffect(() => {
    let alive = true;
    fetch(API)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        const ps = d.prices || [];
        const lt = d.latest || ps[0] || null;
        setS({
          loading: false,
          priceCount: ps.length,
          latestDate: lt?.date || '',
          latestTop: lt?.topPrice === undefined ? null : Number(lt.topPrice),
          latestDown: lt?.downPrice === undefined ? null : Number(lt.downPrice),
          closeCount: (d.closings || []).length,
          note: d.note || '',
          error: '',
        });
      })
      .catch((e: any) => { if (alive) setS((p) => ({...p, loading: false, error: String(e.message || e)})); });
    return () => { alive = false; };
  }, []);
  return s;
}
