// useEnergyQualificationReality.ts —— 设备验收与能源分摊的真数底（2026-12-11 Q76）
//
// 两个页面（/page/equipment-qualification、/page/energy-allocation）原来都是整套设计对照模型：
// 验收情形编号 + 维修/完工/验收/恢复单 + 设备编号 + 测试值 + 编造责任人；能源侧是分摊情形编号 +
// 原分摊运行/来源使用/区间 + 源 60 / 保留 10 / 父 100 子 90。
// 真库实测：equipment_acceptance 0、equipment_commissioning 0、equipment_maintenance_completion 0、
// equipment_downtime 0；energy_boundary_revision 0、energy_allocation_run 0、energy_allocation_line 0、
// energy_charge_event 0，energy_meter 仅 1 条 LEGACY 锚点；设备台账 102 台（全 active）。
import { useEffect, useState } from 'react';

export interface EnergyQualificationReality {
  loading: boolean;
  error: string;
  qualificationAvailable: boolean;
  allocationAvailable: boolean;
  qualificationReason: string;
  allocationReason: string;
  summary: Record<string, number>;
}

const EMPTY: EnergyQualificationReality = {
  loading: true, error: '', qualificationAvailable: false, allocationAvailable: false,
  qualificationReason: '', allocationReason: '', summary: {},
};

export function useEnergyQualificationReality(): EnergyQualificationReality {
  const [s, setS] = useState<EnergyQualificationReality>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/energy-qualification-reality', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false, error: '',
          qualificationAvailable: d?.qualificationAvailable === true,
          allocationAvailable: d?.allocationAvailable === true,
          qualificationReason: String(d?.qualificationReason || ''),
          allocationReason: String(d?.allocationReason || ''),
          summary: d?.summary ?? {},
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
