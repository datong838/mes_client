// 检验标准真实现状（2026-12-09）
// 本页只取真实计数（检验项类型 / 标准条数）；标准编制与发布语义仍在本页模型里，不落正式单据。
// 但「老库有几个检验项类型、有没有检验项数据」是真实的，用它给出规模参照，避免页面全是示例。
// 数据来源：GET /api/tnet/page/inspectionStandards（qaItemType 7 行；qaItem/qaItemRecorder 只有表结构）
import {useEffect, useState} from 'react';

const API = '/api/tnet/page/inspectionStandards';

export interface InspectionStandardSummary {
  loading: boolean;
  itemTypes: number;
  standards: number;
  qaItem: number;
  error: string;
}

export function useInspectionStandardSummary(): InspectionStandardSummary {
  const [state, setState] = useState<InspectionStandardSummary>({loading: true, itemTypes: 0, standards: 0, qaItem: 0, error: ''});
  useEffect(() => {
    let alive = true;
    fetch(API)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => {
        if (!alive) return;
        setState({
          loading: false,
          itemTypes: Number(d.totalItemTypes || 0),
          standards: Number(d.totalStandards || 0),
          qaItem: Number(d.sourceCounts?.qaItem || 0),
          error: '',
        });
      })
      .catch((e: any) => { if (alive) setState({loading: false, itemTypes: 0, standards: 0, qaItem: 0, error: String(e.message || e)}); });
    return () => { alive = false; };
  }, []);
  return state;
}
