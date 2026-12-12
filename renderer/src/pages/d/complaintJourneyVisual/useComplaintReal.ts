// 客诉/质量异常旅程页共用：真库质量案件口径（GET page/quality-case-summary）
import {useEffect, useState} from 'react';

export interface ComplaintReal {
  cases: number; nonconformances: number; inspections: number; inspectionResults: number;
  error?: boolean;
}

const EMPTY: ComplaintReal = {cases: 0, nonconformances: 0, inspections: 0, inspectionResults: 0};

export function useQualityCaseSummary(): ComplaintReal | null {
  const [s, setS] = useState<ComplaintReal | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-case-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        const x = (d && d.summary) || {};
        if (!alive) return;
        setS({
          cases: Number(x.cases) || 0,
          nonconformances: Number(x.nonconformances) || 0,
          inspections: Number(x.inspections) || 0,
          inspectionResults: Number(x.inspectionResults) || 0,
        });
      })
      .catch(() => { if (alive) setS({...EMPTY, error: true}); });
    return () => { alive = false; };
  }, []);
  return s;
}
