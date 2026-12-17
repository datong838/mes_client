import { useEffect, useState } from 'react';

// N59 · ADM-02 终端设备与内部通知 —— 真口径只读 hook（接 page/terminal-governance-summary）。
// 只读，不写任何业务状态；六张治理真表全 0；设备台账 100 台（临时 82）、账号 466 个、
// 表计 1 行 LEGACY 占位（不是真实表计）。

export interface TerminalGovernanceSummary {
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
  siteName?: string;
}

export interface TerminalGovernanceRealityState {
  loading: boolean;
  error: string | null;
  summary: TerminalGovernanceSummary | null;
  note: string | null;
}

export function useTerminalGovernanceReality(): TerminalGovernanceRealityState {
  const [state, setState] = useState<TerminalGovernanceRealityState>({
    loading: true,
    error: null,
    summary: null,
    note: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) {
            setState({ loading: false, error: '当前环境不支持请求', summary: null, note: null });
          }
          return;
        }
        const res = await fetch('/api/tnet/page/terminal-governance-summary', {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`terminal-governance-summary HTTP ${res.status}`);
        const data = (await res.json()) as {
          summary?: TerminalGovernanceSummary;
          note?: string;
        };
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: data.summary ?? null,
          note: data.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            note: null,
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
