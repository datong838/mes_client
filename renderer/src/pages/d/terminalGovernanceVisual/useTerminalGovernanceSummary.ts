// useTerminalGovernanceSummary.ts —— 终端与设备来源页的真实口径（2026-12-10 Q42 / 2026-12-11 C3 补字段）
//
// 本页只读 page/terminal-governance-summary：终端身份、设备来源身份、绑定、仪表、内部通知的计数都取真表；
// 办理动作（登记/绑定/撤销/通知）仍只在本页草稿完成，不落库、不签发令牌。
// 真库现状：terminal_identity / terminal_instance / source_device_identity / source_device_binding /
//   energy_meter_binding / business_notice 全 0；energy_meter 1 行且是 LEGACY_DEFAULT 迁移占位
//   → 真表计 0 台（metersReal=0 / metersAnchor=1），不能写成「仪表 1 台在册」；
//   老库设备信息 100 台 / 临时设备 82 台、可登录账号 466 是真的。
import { useEffect, useState } from 'react';

export interface TerminalGovernanceSummary {
  loading: boolean;
  error: string;
  terminalIdentities: number;
  terminalInstances: number;
  sourceDeviceIdentities: number;
  sourceDeviceBindings: number;
  meterBindings: number;
  meters: number;
  metersReal: number;
  metersAnchor: number;
  businessNotices: number;
  accounts: number;
  legacyDevices: number;
  legacyDevicesTemp: number;
  siteName: string;
}

const EMPTY: TerminalGovernanceSummary = {
  loading: true, error: '', terminalIdentities: 0, terminalInstances: 0,
  sourceDeviceIdentities: 0, sourceDeviceBindings: 0, meterBindings: 0, meters: 0,
  metersReal: 0, metersAnchor: 0,
  businessNotices: 0, accounts: 0, legacyDevices: 0, legacyDevicesTemp: 0, siteName: '',
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const fmt = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function describeTerminalGovernance(s: TerminalGovernanceSummary): string {
  if (s.loading) return '正在核对库里终端与设备来源记录…';
  if (s.error) return `终端与设备来源记录读取失败：${s.error}`;
  return `现有数据：终端身份 ${fmt(s.terminalIdentities)} 个、终端实例 ${fmt(s.terminalInstances)} 个、`
    + `设备来源身份 ${fmt(s.sourceDeviceIdentities)} 个、设备绑定 ${fmt(s.sourceDeviceBindings)} 条、`
    + `能源表计真表 ${fmt(s.metersReal)} 台 / 仪表绑定 ${fmt(s.meterBindings)} 条、内部通知 ${fmt(s.businessNotices)} 条`
    + `（energy_meter 另有 ${fmt(s.metersAnchor)} 行 LEGACY_DEFAULT 迁移占位，不是表计）；`
    + `现有设备台账 ${fmt(s.legacyDevices)} 台（待核设备 ${fmt(s.legacyDevicesTemp)} 台）、`
    + `可登录账号 ${fmt(s.accounts)} 个。`;
}

export function useTerminalGovernanceSummary(): TerminalGovernanceSummary {
  const [s, setS] = useState<TerminalGovernanceSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/terminal-governance-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          terminalIdentities: n(x.terminalIdentities), terminalInstances: n(x.terminalInstances),
          sourceDeviceIdentities: n(x.sourceDeviceIdentities), sourceDeviceBindings: n(x.sourceDeviceBindings),
          meterBindings: n(x.meterBindings), meters: n(x.meters),
          metersReal: n(x.metersReal), metersAnchor: n(x.metersAnchor),
          businessNotices: n(x.businessNotices), accounts: n(x.accounts),
          legacyDevices: n(x.legacyDevices), legacyDevicesTemp: n(x.legacyDevicesTemp),
          siteName: String(x.siteName || ''),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
