// useQualityDisposition.ts —— N35 · QLT-03 隔离品用途与处置
// 只读接真端点 /api/tnet/page/quality-disposition-reality（物料批次 6,413 全待检、
// 不合格 0/处置范围 0/证据 0/放行 0、caseAvailable=false）与
// /api/tnet/page/quality-reality-summary（qaState 原值计数 0/1/2，无字典）。
// 只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface QaStateCount {
  state: string;
  count: number;
}

export interface QualityDispositionState {
  loading: boolean;
  error: string;
  dispositions: number;
  dispositionScopes: number;
  dispositionEvidence: number;
  nonconformances: number;
  releases: number;
  inspectionsReal: number;
  lotsTotal: number;
  lotsPending: number;
  lotsRejected: number;
  caseAvailable: boolean;
  reason: string;
  qaStates: QaStateCount[];
  finishDetails: number;
}

const EMPTY: QualityDispositionState = {
  loading: true,
  error: '',
  dispositions: 0,
  dispositionScopes: 0,
  dispositionEvidence: 0,
  nonconformances: 0,
  releases: 0,
  inspectionsReal: 0,
  lotsTotal: 0,
  lotsPending: 0,
  lotsRejected: 0,
  caseAvailable: false,
  reason: '',
  qaStates: [],
  finishDetails: 0,
};

export function describeQualityDisposition(s: QualityDispositionState): string {
  if (s.loading) return '正在核对隔离品与处置记录…';
  if (s.error) return `隔离品与处置读取失败：${s.error}`;
  return `物料批次 ${s.lotsTotal.toLocaleString('zh-CN')} 批（待检 ${s.lotsPending.toLocaleString('zh-CN')}、不合格 ${s.lotsRejected}）；`
    + `不合格 ${s.nonconformances}、处置决定 ${s.dispositions}、处置范围 ${s.dispositionScopes}、证据 ${s.dispositionEvidence}、放行 ${s.releases}、现有检验单 ${s.inspectionsReal}。`;
}

export function useQualityDisposition(): QualityDispositionState {
  const [s, setS] = useState<QualityDispositionState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/page/quality-disposition-reality'),
      get('/api/tnet/page/quality-reality-summary'),
    ])
      .then(([a, b]: any[]) => {
        if (!alive) return;
        const sm = a?.summary ?? {};
        const qr = b?.summary ?? {};
        const qs = Array.isArray(qr?.qaStates) ? qr.qaStates : [];
        setS({
          loading: false,
          error: '',
          dispositions: Number(sm.dispositions ?? 0),
          dispositionScopes: Number(sm.dispositionScopes ?? 0),
          dispositionEvidence: Number(sm.dispositionEvidence ?? 0),
          nonconformances: Number(sm.nonconformances ?? 0),
          releases: Number(sm.releases ?? 0),
          inspectionsReal: Number(sm.inspectionsReal ?? 0),
          lotsTotal: Number(sm.lotsTotal ?? 0),
          lotsPending: Number(sm.lotsPending ?? 0),
          lotsRejected: Number(sm.lotsRejected ?? 0),
          caseAvailable: Boolean(a?.caseAvailable),
          reason: String(a?.reason ?? ''),
          qaStates: qs.map((r: any) => ({ state: String(r?.state ?? ''), count: Number(r?.count ?? 0) })),
          finishDetails: Number(qr?.finishDetails ?? 0),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
