// @ts-nocheck — N61 / 审计恢复与安全诊断的「审计差异真对象」读取 hook
//
// 端点（服务端已就绪，本卡只做前端接线，不改端点、不改数据）：
//   GET /api/tnet/page/correction-journey ← 排产项目计划/完工差异（4,778 项，diffQty>0 欠产 / <0 超产）
//
// 纪律（R22/R10）：差异对象只用于「审计发现」核对，不把本地合成案例当差异记录；
// 契约表为 0 时如实说明，不生成更正单、不指定负责人、不把差异当已更正。
import { useEffect, useState } from 'react';

export interface JourneyRow {
  id: string;
  productionOrderNo: string;
  productName: string;
  batchNo: string;
  plannedQty: number;
  actualQty: number;
  diffQty: number;
  diffReason: string;
  status: string;
  owner: string;
  updatedAt: string;
}

export interface CorrectionJourneyState {
  loading: boolean;
  error: string;
  items: JourneyRow[];
  total: number;
  note: string;
}

const EMPTY: CorrectionJourneyState = { loading: true, error: '', items: [], total: 0, note: '' };

export function describeCorrectionJourney(s: CorrectionJourneyState): string {
  if (s.loading) return '正在核对排产项目计划与完工差异…';
  if (s.error) return `审计差异读取失败：${s.error}`;
  const short = s.items.filter((i) => Number(i.diffQty) > 0).length;
  const over = s.items.filter((i) => Number(i.diffQty) < 0).length;
  return `排产项目差异 ${Number(s.total || 0).toLocaleString('zh-CN')} 项（本页前 ${s.items.length} 项：欠产 ${short} / 超产 ${over}）；`
    + '差异不等于已更正，更正与恢复记录尚未建立，本页只做审计发现核对。';
}

export function useCorrectionJourney(pageSize = 20): CorrectionJourneyState {
  const [s, setS] = useState<CorrectionJourneyState>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch(`/api/tnet/page/correction-journey?page=1&pageSize=${pageSize}`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '',
          items: d?.items || [], total: Number(d?.total || 0), note: d?.note || '',
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, [pageSize]);
  return s;
}
