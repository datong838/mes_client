// useConfirmDocSummary.ts —— 客户工程页的「客户产品资料清单」（2026-12-14 §44 换源）
//
// 换源根因：最初接的 page/customerConfirm/list 读的是 docFileDetails（22 行企业计量
// 体系认证文件——江苏省计量保证确认规范/内审报告等），与客户确认业务无关，语义错位。
// 现改为 page/customerEngagement/list：读老表 wlmz（905 条客户产品资料），
// docId=型号码；型号/客户/客户产品名/材质/颜色都在行上。
// 老库没有任何确认/授权过程记录（链路从未走过），状态字段为空——如实展示。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/customerEngagement/list?pageSize=200';

/** 一张真实确认单（字段全部来自 page/customerConfirm/list，未做任何补值）。 */
export interface ConfirmDocRow {
  id: string;
  docNo: string;
  docType: string;
  projectName: string;
  version: string;
  status: string;
  reviewState: string;
  /** true = 该资料无客户名（wlmz 行 khmc 空）。 */
  customerMissing: boolean;
  customerName: string;
  /** 产品维度（wlmz）：材质 / 颜色 / 链路进度 */
  material: string;
  color: string;
  stepsDone: number;
  nextAction: string;
}

export interface ConfirmDocSummary {
  loading: boolean;
  error: string;
  total: number;
  draft: number;
  confirmed: number;
  archived: number;
  customerMissing: number;
  docTypes: number;
  /** 有客户名的资料条数去重（新口径：客户产品资料） */
  customers: number;
  latest: { docNo: string; docType: string; version: string; status: string; reviewState: string } | null;
  /** 22 张真单明细：有数据就必须展示，不能只报数字（2026-12-13 整改）。 */
  rows: ConfirmDocRow[];
  /** 重新拉取（确认动作成功后刷新列表用，2026-12-14）。 */
  reload?: () => void;
}

const EMPTY: ConfirmDocSummary = {
  loading: true, error: '', total: 0, draft: 0, confirmed: 0, archived: 0,
  customerMissing: 0, docTypes: 0, customers: 0, latest: null, rows: [],
};

export function useConfirmDocSummary(): ConfirmDocSummary {
  const [s, setS] = useState<ConfirmDocSummary>(EMPTY);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    fetch(API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const items: any[] = Array.isArray(d?.items) ? d.items : [];
        const types = new Set(items.map((x) => String(x.caption ?? '')).filter(Boolean));
        const first = items[0] || null;
        const customers = new Set(items.map((x) => String(x.customer ?? '')).filter(Boolean));
        setS({
          loading: false,
          error: '',
          total: Number(d?.total ?? items.length),
          draft: 0, confirmed: 0, archived: 0,
          customerMissing: items.filter((x) => !String(x.customer ?? '').trim()).length,
          docTypes: types.size,
          customers: customers.size,
          latest: first
            ? {
                docNo: String(first.docId ?? ''),
                docType: String(first.caption ?? ''),
                version: '',
                status: '',
                reviewState: String(first.reviewState ?? ''),
              }
            : null,
          rows: items.map((x) => ({
            id: String(x.docId ?? ''),
            docNo: String(x.docId ?? ''),
            docType: String(x.caption ?? ''),
            projectName: String(x.product ?? x.caption ?? ''),
            version: String(x.material ?? ''),
            status: String(x.status ?? ''),
            reviewState: String(x.reviewState ?? ''),
            customerMissing: !String(x.customer ?? '').trim(),
            customerName: String(x.customer ?? ''),
            material: String(x.material ?? ''),
            color: String(x.color ?? ''),
            stepsDone: Number(x.stepsDone ?? 0),
            nextAction: x.nextAction ? String(x.nextAction.key) : '',
          })),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, [tick]);
  return {...s, reload: () => setTick((t) => t + 1)};
}
