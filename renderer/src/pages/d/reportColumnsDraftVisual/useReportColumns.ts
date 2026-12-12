/**
 * 生产日报列配置 —— 真实数据（2026-12-10）
 *
 * 来源：GET /api/tnet/page/reportColumnsDraft —— 老库日报列字典 **21 列**
 *   字段：column / order / visible / label / desc / sample
 *   每列带一个 sample 值（老库首行真实取值），所以页面能做到「选列 → 看到真实样例行」。
 *   label 为空时按备注显示 desc（服务端 note 已说明：字典里该条只写了备注）。
 *   服务端**没有列配置的写通道**（只读），页面上的勾选只影响本页预览。
 */
import { useEffect, useState } from 'react';

export interface ReportColumn { id: string; label: string; desc?: string; sample?: string }

export function useReportColumns() {
  const [columns, setColumns] = useState<ReportColumn[]>([]);
  const [sampleRow, setSampleRow] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch('/api/tnet/page/reportColumnsDraft?pageSize=200')
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        const items = (d?.items || []) as Array<{
          column: string; order: number; visible: boolean; label: string; desc: string; sample: string;
        }>;
        const cols: ReportColumn[] = items
          .slice()
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map((it) => ({
            id: it.column,
            label: (it.label || '').trim() || `（无表头）${(it.desc || '').trim() || it.column}`,
            desc: it.desc || '',
            sample: it.sample || '',
          }));
        const row: Record<string, string> = {};
        for (const c of cols) row[c.id] = c.sample || '—';
        setColumns(cols);
        setSampleRow(row);
      })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return { columns, sampleRow, loading, error };
}
