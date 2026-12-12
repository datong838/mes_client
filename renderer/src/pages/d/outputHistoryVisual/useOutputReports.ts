/**
 * 生产日报生成记录 —— 真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/page/outputHistory?groupBy=report
 *   老库报工明细 307,199 行按 sourceDjbh（日报号）归并 → **1,462 张日报**
 *   每张：reportNo / reportDate / lines / pcs / tons / failedLines / pendingLines
 *
 * 老库**没有**「生成状态」字段（qaState 只有 0/1/2 三个值且无字典），
 * 所以页面不编「排队中 / 生成失败」这类状态，只按真实计数说明：
 *   有 qaState=2 的行 → 「含质量异常行 N 条」
 *   有 qaState=1 的行 → 「含待处理行 N 条」
 *   都没有 → 「已生成」
 */
import { useEffect, useState } from 'react';

export interface ReportRecord {
  reportNo: string;
  reportDate: string;
  lines: number;
  pcs: number;
  tons: number;
  failedLines: number;
  pendingLines: number;
}

export interface ReportLine {
  lineCode: string;
  productCode: string;
  productName: string;
  pcs: number;
  kg: number;
  finishDate: string;
  qaState: string;
}

const BASE = '/api/tnet/page/outputHistory';

export function useOutputReports(pageSize = 60) {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch(`${BASE}?groupBy=report&pageSize=${pageSize}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setReports((d?.reports || []) as ReportRecord[]);
        setTotal(Number(d?.totalReports ?? 0));
      })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [pageSize]);

  return { reports, total, loading, error };
}

export function useReportLines(reportNo: string) {
  const [rows, setRows] = useState<ReportLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!reportNo) { setRows([]); return; }
    let alive = true;
    setLoading(true); setError('');
    fetch(`${BASE}?reportNo=${encodeURIComponent(reportNo)}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => { if (alive) setRows((d?.rows || []) as ReportLine[]); })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [reportNo]);
  return { rows, loading, error };
}
