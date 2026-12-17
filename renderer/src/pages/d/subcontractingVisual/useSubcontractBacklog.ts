// useSubcontractBacklog.ts —— 委外页的「全库真实口径」（2026-12-10 Q24）
//
// 为什么需要：subcontractingVisual 的 12 个工作区全是 fixture（订单号 WW-2026-100、
// DRILL-DISPATCH-*、数量 300 kg…），页面 0 次 fetch。但真数据都在：
//   加工单 1,296 / 委托方来料收货 1,985 / 我方料发出 1,697 / 成本组合 156（费用合计 910.68 万）
//   新实体委外单 2,029（page/subcontract-journey）
//
// 这里只取「全库规模」，让页头说清真实边界；具体收发明细/成本仍走各自工作区，不在这里编。
import { useEffect, useState } from 'react';

export interface SubcontractBacklog {
  loading: boolean;
  error: string;
  bills: number;         // 加工单（委托加工票）
  receipts: number;      // 委托方来料收货
  issues: number;        // 我方料发出
  costGroups: number;    // 成本口径组合数
  feeTotal: number;      // 费用合计（元）
  productCount: number;  // 涉及产品数
  orders: number;        // 本系统委外单
  note: string;
}

const EMPTY: SubcontractBacklog = {
  loading: true, error: '', bills: 0, receipts: 0, issues: 0,
  costGroups: 0, feeTotal: 0, productCount: 0, orders: 0, note: '',
};

const get = (url: string) =>
  fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));

export function useSubcontractBacklog(): SubcontractBacklog {
  const [s, setS] = useState<SubcontractBacklog>(EMPTY);
  useEffect(() => {
    let alive = true;
    const base = '/api/tnet/page/subcontract-bill';
    Promise.all([
      get(`${base}?pageSize=1`),
      get(`${base}?stage=receipt&pageSize=1`),
      get(`${base}?stage=issue&pageSize=1`),
      get(`${base}?view=cost&pageSize=1`),
      get('/api/tnet/page/subcontract-journey?pageSize=1'),
    ])
      .then(([b, r, i, c, j]) => {
        if (!alive) return;
        setS({
          loading: false,
          error: '',
          bills: Number(b?.total ?? 0),
          receipts: Number(r?.total ?? 0),
          issues: Number(i?.total ?? 0),
          costGroups: Number(c?.total ?? 0),
          feeTotal: Number(c?.feeTotal ?? 0),
          productCount: Number(c?.productCount ?? 0),
          orders: Number(j?.total ?? 0),
          note: String(c?.note ?? ''),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
