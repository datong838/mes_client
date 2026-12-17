import { useEffect, useState } from 'react';

// N69 · X-01 / BUY-04 废铝换棒与委外差异结算交接 —— 真口径只读 hook。
// 接 page/aluminiumExchange / page/material-outbound-list / material-requisition/list（只读，不写任何业务状态）。
// 换棒单 0 条、铝废料物料 0 条；真实量是铝棒出库累计、材料出库/入库/领料三张老库单据与委外表底行。

export interface ConversionSettlementRealityState {
  loading: boolean;
  error: string | null;
  exchangeTotal: number | null;
  rodOutboundKg: number | null;
  scrapMaterialCount: number | null;
  outboundTotal: number | null;
  inboundTotal: number | null;
  requisitionTotal: number | null;
  note: string | null;
}

export function useConversionSettlementReality(): ConversionSettlementRealityState {
  const [state, setState] = useState<ConversionSettlementRealityState>({
    loading: true,
    error: null,
    exchangeTotal: null,
    rodOutboundKg: null,
    scrapMaterialCount: null,
    outboundTotal: null,
    inboundTotal: null,
    requisitionTotal: null,
    note: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) setState((s) => ({ ...s, loading: false, error: '当前环境不支持请求' }));
          return;
        }
        const [exRes, outRes, inRes, reqRes] = await Promise.all([
          fetch('/api/tnet/page/aluminiumExchange'),
          fetch('/api/tnet/page/material-outbound-list?pageSize=1'),
          fetch('/api/tnet/page/material-inbound-list?pageSize=1'),
          fetch('/api/tnet/material-requisition/list?pageSize=1'),
        ]);
        if (!exRes.ok) throw new Error(`page/aluminiumExchange HTTP ${exRes.status}`);
        const exData = (await exRes.json()) as {
          total?: number;
          reference?: { rodOutboundKg?: number; scrapMaterialCount?: number };
          note?: string;
        };
        const outData = outRes.ok ? ((await outRes.json()) as { total?: number }) : null;
        const inData = inRes.ok ? ((await inRes.json()) as { total?: number }) : null;
        const reqData = reqRes.ok ? ((await reqRes.json()) as { total?: number }) : null;
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          exchangeTotal: typeof exData.total === 'number' ? exData.total : null,
          rodOutboundKg:
            typeof exData.reference?.rodOutboundKg === 'number' ? exData.reference.rodOutboundKg : null,
          scrapMaterialCount:
            typeof exData.reference?.scrapMaterialCount === 'number'
              ? exData.reference.scrapMaterialCount
              : null,
          outboundTotal: typeof outData?.total === 'number' ? outData.total : null,
          inboundTotal: typeof inData?.total === 'number' ? inData.total : null,
          requisitionTotal: typeof reqData?.total === 'number' ? reqData.total : null,
          note: exData.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState((s) => ({
            ...s,
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
          }));
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
