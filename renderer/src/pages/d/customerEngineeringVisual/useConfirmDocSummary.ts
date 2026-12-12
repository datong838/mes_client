// useConfirmDocSummary.ts —— 客户工程确认页的「真实确认单口径」（2026-12-10 Q21）
//
// 为什么需要：页面此前 0 次请求，客户名、送审包、回应全部是 fixture。
// 库里其实有真实客户确认单（page/customerConfirm/list），但只有 22 条，且：
//   · 状态：DRAFT 18 / ARCHIVED 4 / **CONFIRMED 0**
//   · 版本：全部 A0
//   · customerMissing：**22/22 全为 true**（客户字段整体缺失）
// 这三条决定页面能说什么、不能说什么：不能展示「已确认」的案例来暗示库里有客户同意。
//
// 22 条 < 一次请求上限 200，所以这里取一页即可，不需要服务端聚合（也没有截断风险）。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/customerConfirm/list?pageSize=200';

export interface ConfirmDocSummary {
  loading: boolean;
  error: string;
  total: number;
  draft: number;
  confirmed: number;
  archived: number;
  customerMissing: number;
  docTypes: number;
  latest: { docNo: string; docType: string; version: string; status: string; reviewState: string } | null;
}

const EMPTY: ConfirmDocSummary = {
  loading: true, error: '', total: 0, draft: 0, confirmed: 0, archived: 0,
  customerMissing: 0, docTypes: 0, latest: null,
};

export function useConfirmDocSummary(): ConfirmDocSummary {
  const [s, setS] = useState<ConfirmDocSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch(API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const items: any[] = Array.isArray(d?.items) ? d.items : [];
        const count = (st: string) => items.filter((x) => x.status === st).length;
        const types = new Set(items.map((x) => String(x.docType ?? '')).filter(Boolean));
        const first = items[0] || null;
        setS({
          loading: false,
          error: '',
          total: Number(d?.total ?? items.length),
          draft: count('DRAFT'),
          confirmed: count('CONFIRMED'),
          archived: count('ARCHIVED'),
          customerMissing: items.filter((x) => x.customerMissing).length,
          docTypes: types.size,
          latest: first
            ? {
                docNo: String(first.docNo ?? ''),
                docType: String(first.docType ?? ''),
                version: String(first.version ?? ''),
                status: String(first.status ?? ''),
                reviewState: String(first.reviewState ?? ''),
              }
            : null,
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
