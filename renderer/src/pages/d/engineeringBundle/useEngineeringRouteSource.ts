// useEngineeringRouteSource —— 工程路线编制的真实来源（F24，2026-12-12）
//
// 为什么要有它：本工作区此前不请求任何端点，工序写死 DEMO-OP-*、工时/良率/温度全是编的。
// W2 把 route_revision 修成「1,386 条路线 × N 道工序」之后，这里改读真实路线与工序字典。
//
// 口径：
//   · 只读一次；loading/error 都不兜底成假数据（页面保持原样，不填假值）；
//   · 参数实体 0 行就如实带 0，页面侧据此说明「本库无受控参数定义」。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/engineering-route-source';

export interface RouteSource {
  state: 'loading' | 'ready' | 'error';
  error?: string;
  operationTypes: Array<{ id: string; code: string; name: string }>;
  routes: Array<{ code: string; stepCount: number }>;
  route: null | {
    code: string;
    steps: Array<{
      stepNo: number; operationId: string | null; operationCode: string | null; operationName: string | null;
      standardMinutes: number | null; yieldRatio: number | null; allowSubcontract: boolean; parameters: unknown;
    }>;
  };
  params: { definitions: number; profileRevisions: number; values: number };
  note?: string;
}

const EMPTY: RouteSource = {
  state: 'loading',
  operationTypes: [],
  routes: [],
  route: null,
  params: { definitions: 0, profileRevisions: 0, values: 0 },
};

export function useEngineeringRouteSource(code?: string): RouteSource {
  const [src, setSrc] = useState<RouteSource>(EMPTY);
  useEffect(() => {
    let alive = true;
    const url = code ? `${API}?code=${encodeURIComponent(code)}` : API;
    fetch(url, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        if (!alive) return;
        setSrc({ ...EMPTY, ...d, state: 'ready' });
      })
      .catch((e) => {
        if (!alive) return;
        setSrc({ ...EMPTY, state: 'error', error: String(e && e.message ? e.message : e) });
      });
    return () => { alive = false; };
  }, [code]);
  return src;
}
