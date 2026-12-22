import React from 'react';
import { useTerminalGovernanceReality, type TerminalGovernanceSummary } from './useTerminalGovernanceReality';

// N59 · ADM-02 终端设备与内部通知 —— 只读核对区。
// 集中只读展示 terminal-governance-summary 现有记录数；
// 只读核对，不办理、不写任何业务状态（B08 纪律）。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: Exclude<keyof TerminalGovernanceSummary, 'siteName'>; label: string }> = [
  { key: 'terminalIdentities', label: '终端身份' },
  { key: 'terminalInstances', label: '终端实例' },
  { key: 'sourceDeviceIdentities', label: '设备来源身份' },
  { key: 'sourceDeviceBindings', label: '设备绑定' },
  { key: 'meterBindings', label: '仪表绑定' },
  { key: 'meters', label: '表计' },
  { key: 'metersReal', label: '有效表计' },
  { key: 'metersAnchor', label: '历史迁移记录' },
  { key: 'businessNotices', label: '内部通知' },
  { key: 'accounts', label: '账号' },
  { key: 'legacyDevices', label: '设备台账' },
  { key: 'legacyDevicesTemp', label: '待核设备' },
];

export default function TerminalGovernanceRealityReview() {
  const { loading, error, summary, note } = useTerminalGovernanceReality();

  return (
    <section
      className="tg-reality-review"
      data-testid="terminal-governance-reality-review"
      aria-label="终端设备与内部通知当前记录"
    >
      <div className="ui-panel-head">
        <h3>终端设备与内部通知当前记录（只读查看）</h3>
      </div>
      {loading ? (
        <p className="tg-reality-note">正在读取当前记录…</p>
      ) : error ? (
        <p className="tg-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : !summary ? (
        <p className="tg-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : (
        <>
          <div className="tg-reality-grid">
            {ROWS.map((r) => (
              <div className="tg-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {note ? <p className="tg-reality-note">{note}</p> : null}
          <p className="tg-reality-foot">以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。</p>
        </>
      )}
    </section>
  );
}
