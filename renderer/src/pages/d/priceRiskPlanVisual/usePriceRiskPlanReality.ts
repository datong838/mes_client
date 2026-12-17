import { useEffect, useState } from 'react';

// N64 · MGT-03 价格敞口套保与资金计划 —— 真口径只读 hook。
// 接 price-master-summary + priceRiskPlan + priceRiskPlan/plan（只读，不写任何业务状态）。
// 价格主数据 3 项、价格风险计划 items、资金计划 3 档是真；核心 21 表全 0。

export interface PriceMasterSummary {
  productPrice: number;
  approvedPrice: number;
  salePrice: number;
}

export interface PriceRiskItem {
  id: string;
  commodity?: string;
  unit?: string;
  avgPrice?: number;
  marketPrice?: number;
  exposure?: number;
  priceChange?: number;
  changeRate?: number;
}

export interface FundPlanItem {
  id: string;
  commodity?: string;
  plannedAmount?: number;
  plannedDate?: string;
  horizonDays?: number;
  status?: string;
}

export interface PriceRiskPlanRealityState {
  loading: boolean;
  error: string | null;
  master: PriceMasterSummary | null;
  masterNote: string | null;
  riskTotal: number | null;
  riskItems: PriceRiskItem[];
  planTotal: number | null;
  planItems: FundPlanItem[];
  planNote: string | null;
}

export function usePriceRiskPlanReality(): PriceRiskPlanRealityState {
  const [state, setState] = useState<PriceRiskPlanRealityState>({
    loading: true,
    error: null,
    master: null,
    masterNote: null,
    riskTotal: null,
    riskItems: [],
    planTotal: null,
    planItems: [],
    planNote: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) {
            setState({
              loading: false,
              error: '当前环境不支持请求',
              master: null,
              masterNote: null,
              riskTotal: null,
              riskItems: [],
              planTotal: null,
              planItems: [],
              planNote: null,
            });
          }
          return;
        }
        const [mRes, rRes, pRes] = await Promise.all([
          fetch('/api/tnet/page/price-master-summary'),
          fetch('/api/tnet/page/priceRiskPlan'),
          fetch('/api/tnet/page/priceRiskPlan/plan'),
        ]);
        if (!mRes.ok) throw new Error(`price-master-summary HTTP ${mRes.status}`);
        const mData = (await mRes.json()) as { summary?: PriceMasterSummary; note?: string };
        const rData = rRes.ok
          ? ((await rRes.json()) as { items?: PriceRiskItem[]; total?: number })
          : null;
        const pData = pRes.ok
          ? ((await pRes.json()) as { items?: FundPlanItem[]; total?: number; note?: string })
          : null;
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          master: mData.summary ?? null,
          masterNote: mData.note ?? null,
          riskTotal: typeof rData?.total === 'number' ? rData.total : null,
          riskItems: Array.isArray(rData?.items) ? rData.items : [],
          planTotal: typeof pData?.total === 'number' ? pData.total : null,
          planItems: Array.isArray(pData?.items) ? pData.items : [],
          planNote: pData?.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            master: null,
            masterNote: null,
            riskTotal: null,
            riskItems: [],
            planTotal: null,
            planItems: [],
            planNote: null,
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
