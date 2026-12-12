/**
 * 承兑票据真实数据（2026-12-10）
 *
 * 数据来源：GET /api/tnet/billTracking
 *   一行 = 一张票据（老库 hkhl 货款回笼 1,601 行）。
 *   服务端同时给全量 summary（不受分页影响），页面的张数/金额/状态分布必须用它，
 *   不能拿已加载的那一页去加。
 *
 * **三处老库确实没有的字段，页面一律显示「来源缺失」，不编数**：
 *   ① 票面到期日：老库只有 payDate（付款日，9.6% 有值），没有票面到期日字段；
 *   ② 保管人 / 保管位置 / 责任岗：老库没有任何票据保管台账；
 *   ③ 贴现 / 背书 / 作废：老库无对应记录（auditState 1,601 行全为 00）。
 */
import { useEffect, useState } from 'react';

export interface BillSummary {
  bills: number;
  amountTotal: number;
  settled: number;
  issued: number;
  withPayDate: number;
  payDateCoveragePct: number;
  payDateMin: string | null;
  payDateMax: string | null;
  latestIssue: string | null;
  withDrawer: number;
  payees: number;
}

export interface BillRow {
  billNo: string;
  drawer: string;
  payee: string;
  amount: number;
  currency: string;
  issueDate: string;
  dueDate: string;
  status: string;
  lastFollowUpAt: string | null;
  remark: string;
}

const EMPTY: BillSummary = {
  bills: 0, amountTotal: 0, settled: 0, issued: 0, withPayDate: 0,
  payDateCoveragePct: 0, payDateMin: null, payDateMax: null, latestIssue: null,
  withDrawer: 0, payees: 0,
};

const API = '/api/tnet/billTracking?pageSize=200';

export function useBillTracking() {
  const [summary, setSummary] = useState<BillSummary>(EMPTY);
  const [rows, setRows] = useState<BillRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch(API)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setSummary({ ...EMPTY, ...(d?.summary || {}) });
        setRows(Array.isArray(d?.rows) ? d.rows : []);
      })
      .catch((e: any) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return { summary, rows, loading, error };
}
