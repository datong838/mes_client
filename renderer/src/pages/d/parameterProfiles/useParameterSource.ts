// useParameterSource —— 工序参数清单页的真实来源读数（N10，2026-12-17）
//
// 为什么要有它：本页原无任何请求，数据全部来自本地 profileModel；
// 而真表 engineering_parameter_definition / route_parameter_profile_* / route_step_parameter_value 全 0 行。
// 这里只接真实端点 GET /api/tnet/page/engineering-route-source（operationTypes 91 / routes 50 /
// 当前路线 24 道工序 / params 0-0-0），如实给出「有面无数据」的来源计数，不补假值、不兜底。
import { useEffect, useState } from 'react';

const API = '/api/tnet/page/engineering-route-source';

export interface ParameterSourceState {
  state: 'loading' | 'ready' | 'error';
  error?: string;
  operationTypes: Array<{ id: string; code: string; name: string }>;
  routes: Array<{ code: string; stepCount: number }>;
  route: null | { code: string; steps: Array<{ stepNo: number; operationCode: string | null; operationName: string | null }> };
  params: { definitions: number; profileRevisions: number; values: number };
  note?: string;
}

export const EMPTY_PARAMETER_SOURCE: ParameterSourceState = {
  state: 'loading',
  operationTypes: [],
  routes: [],
  route: null,
  params: { definitions: 0, profileRevisions: 0, values: 0 },
};

export function useParameterSource(): ParameterSourceState {
  const [src, setSrc] = useState<ParameterSourceState>(EMPTY_PARAMETER_SOURCE);
  useEffect(() => {
    let alive = true;
    fetch(API, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        if (!alive) return;
        setSrc({
          ...EMPTY_PARAMETER_SOURCE,
          ...d,
          params: {
            definitions: Number(d?.params?.definitions ?? 0),
            profileRevisions: Number(d?.params?.profileRevisions ?? 0),
            values: Number(d?.params?.values ?? 0),
          },
          state: 'ready',
        });
      })
      .catch((e) => {
        if (!alive) return;
        setSrc({ ...EMPTY_PARAMETER_SOURCE, state: 'error', error: String(e && e.message ? e.message : e) });
      });
    return () => { alive = false; };
  }, []);
  return src;
}

export const PARAMETER_SOURCE_API = API;
