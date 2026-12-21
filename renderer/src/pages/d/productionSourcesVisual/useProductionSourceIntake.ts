// useProductionSourceIntake.ts —— B06 / N13 服务端读取生产来源发布结果（2b）
//
// 背景：接收页原来只读本地会话快照 useWorkspaceSnapshot('pln01-production-sources-v1')，
// 服务端落库后新会话/无本地缓存仍显示 missing（落库 ≠ confirmed）。
// 现在页面主真相是服务端 GET /api/tnet/page/production-source/intake：
//   · 正常：status = confirmed / unreleased / missing（服务端口径，含 status/工序/sourceMappings/校验结果）；
//   · 断网降级：服务端不可达时才回落到本地会话快照，并明确标注 degraded，不冒充服务端已确认。
import { useEffect, useRef, useState } from 'react';
import { useWorkspaceSnapshot } from '../customerDemand/WorkspaceSession';

export interface IntakeCheck {
  key: string;
  label: string;
  passed: boolean;
}

export interface SourceIntakeView {
  loading: boolean;
  error: string;
  status: 'confirmed' | 'unreleased' | 'missing' | 'unknown';
  confirmed: boolean;
  /** 与 pln01-production-sources-v1 等价的服务端只读结构（供 readProductionPlanIntake 消费） */
  source: unknown;
  degraded: boolean;
  note: string;
  validation: { passed: boolean; checks: IntakeCheck[]; issues: string[] };
  draft: Record<string, unknown> | null;
  release: Record<string, unknown> | null;
  operations: number;
  sourceMappings: number;
}

const EMPTY: SourceIntakeView = {
  loading: true, error: '', status: 'unknown', confirmed: false, source: null, degraded: false,
  note: '', validation: { passed: false, checks: [], issues: [] },
  draft: null, release: null, operations: 0, sourceMappings: 0,
};

export function useProductionSourceIntake(): SourceIntakeView {
  const [s, setS] = useState<SourceIntakeView>(EMPTY);
  // 仅作断网降级：本地会话快照（不参与服务端正常路径）
  const localSnapshot = useWorkspaceSnapshot('pln01-production-sources-v1');
  const localRef = useRef(localSnapshot);
  localRef.current = localSnapshot;

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/production-source/intake', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '', status: d?.status ?? 'missing', confirmed: d?.confirmed === true,
          source: d?.source ?? null, degraded: false, note: String(d?.note ?? ''),
          validation: d?.validation ?? { passed: false, checks: [], issues: [] },
          draft: d?.draft ?? null, release: d?.release ?? null,
          operations: Array.isArray(d?.operations) ? d.operations.length : 0,
          sourceMappings: Array.isArray(d?.sourceMappings) ? d.sourceMappings.length : 0,
        });
      })
      .catch((e: any) => {
        if (!alive) return;
        const fallback = localRef.current ?? null;
        setS({
          loading: false, error: String(e?.message || e), status: 'unknown', confirmed: false,
          source: fallback, degraded: true,
          note: fallback
            ? '当前显示的是本页临时记录（不代表已确认发布）；请稍后重试。'
            : '本页不显示已确认的生产单；请稍后重试，或回需求齐套与生产来源核对原发布回执。',
          validation: { passed: false, checks: [], issues: [String(e?.message || e)] },
          draft: null, release: null, operations: 0, sourceMappings: 0,
        });
      });
    return () => { alive = false; };
  }, []);

  return s;
}
