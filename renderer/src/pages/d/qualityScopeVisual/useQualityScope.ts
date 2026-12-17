// useQualityScope.ts —— N36 · QLT-03 免检与件质量
// 只读接真端点 /api/tnet/page/quality-scope-reality（可用供应商 187 家、物料 6,496 个；
// 免检依据版本 0、使用 0、观察 0、尝试 0；库内真实质量状态在完工明细 307,199 行）。
// 只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface QualityScopeSupplier {
  code: string;
  name: string;
}

export interface QualityScopeState {
  loading: boolean;
  error: string;
  suppliers: number;
  items: number;
  exemptionRevisions: number;
  exemptionUses: number;
  observations: number;
  attempts: number;
  finishTotal: number;
  qaNormal: number;
  qaRework: number;
  qaScrap: number;
  supplierRows: QualityScopeSupplier[];
}

const EMPTY: QualityScopeState = {
  loading: true,
  error: '',
  suppliers: 0,
  items: 0,
  exemptionRevisions: 0,
  exemptionUses: 0,
  observations: 0,
  attempts: 0,
  finishTotal: 0,
  qaNormal: 0,
  qaRework: 0,
  qaScrap: 0,
  supplierRows: [],
};

export function describeQualityScope(s: QualityScopeState): string {
  if (s.loading) return '正在核对免检与件质量真数据…';
  if (s.error) return `免检与件质量读取失败：${s.error}`;
  return `可用供应商 ${s.suppliers.toLocaleString('zh-CN')} 家、物料 ${s.items.toLocaleString('zh-CN')} 个；`
    + `免检依据版本 ${s.exemptionRevisions} 条、使用 ${s.exemptionUses} 条；检验观察 ${s.observations} 条、测量尝试 ${s.attempts} 条；`
    + `完工明细 ${s.finishTotal.toLocaleString('zh-CN')} 行（正常 ${s.qaNormal.toLocaleString('zh-CN')} / 返工 ${s.qaRework.toLocaleString('zh-CN')} / 报废 ${s.qaScrap.toLocaleString('zh-CN')}）。`;
}

export function useQualityScope(): QualityScopeState {
  const [s, setS] = useState<QualityScopeState>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-scope-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const sm = d?.summary ?? {};
        const sup = Array.isArray(d?.suppliers) ? d.suppliers : [];
        setS({
          loading: false,
          error: '',
          suppliers: Number(sm.suppliers ?? 0),
          items: Number(sm.items ?? 0),
          exemptionRevisions: Number(sm.exemptionRevisions ?? 0),
          exemptionUses: Number(sm.exemptionUses ?? 0),
          observations: Number(sm.observations ?? 0),
          attempts: Number(sm.attempts ?? 0),
          finishTotal: Number(sm.finishTotal ?? 0),
          qaNormal: Number(sm.qaNormal ?? 0),
          qaRework: Number(sm.qaRework ?? 0),
          qaScrap: Number(sm.qaScrap ?? 0),
          supplierRows: sup.slice(0, 6).map((r: any) => ({
            code: String(r?.code ?? ''),
            name: String(r?.name ?? ''),
          })),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
