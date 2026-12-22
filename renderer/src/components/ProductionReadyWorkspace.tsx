import React, { useState } from 'react';

/**
 * 生产准备与开工合并页（B105 · 六域同构方案 §2，G-WH-1 方向 A 样板）
 *
 * 生产准备族 4 页（开工前基线核对 / 安排生产需求 / 生产任务准备情况 / 生产准备缺口）
 * 此前各占一条路由；合并为一页 4 段，点分段只切内容不跳页，主链锚 SHOP-01（开工准备段）。
 */

export interface ReadySegment {
  path: string;
  label: string;
  note: string;
}

export const READY_SEGMENTS: readonly ReadySegment[] = [
  { path: '/page/shop-start-check', label: '开工前基线核对', note: '开工条件与基线数据核对' },
  { path: '/page/production-allocation', label: '安排生产需求', note: '按需求分配产线与产能' },
  { path: '/page/task-preparation', label: '任务准备情况', note: '备产任务与齐套核对' },
  { path: '/page/production-shortage-review', label: '生产准备缺口', note: '缺料缺件与待补核对' },
] as const;

const SEG_MARKS = ['①', '②', '③', '④'];

export function readyIndexOf(route: string): number {
  return READY_SEGMENTS.findIndex(
    (segment) => segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface ProductionReadyWorkspaceProps {
  initial: string;
  panels: Record<string, React.ReactNode>;
}

export function ProductionReadyWorkspace({ initial, panels }: ProductionReadyWorkspaceProps): React.ReactElement {
  const startIdx = readyIndexOf(initial) >= 0 ? readyIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: READY_SEGMENTS[startIdx].path,
  });
  if (state.route !== initial) {
    const nextIdx = readyIndexOf(initial) >= 0 ? readyIndexOf(initial) : 0;
    setState({ route: initial, active: READY_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : READY_SEGMENTS[startIdx].path;
  const activeIdx = readyIndexOf(active);
  const prevSeg = activeIdx > 0 ? READY_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < READY_SEGMENTS.length - 1 ? READY_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace production-ready-workspace" data-testid="production-ready-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="生产准备分段">
        {READY_SEGMENTS.map((seg, index) => (
          <button
            key={seg.path}
            type="button"
            role="tab"
            aria-selected={active === seg.path}
            onClick={() => setState({ route: initial, active: seg.path })}
          >
            <strong>{SEG_MARKS[index] ?? `${index + 1}`} {seg.label}</strong>
            <small>{seg.note}</small>
          </button>
        ))}
      </div>
      <p className="ledger-step-note">
        {prevSeg ? `上一段「${prevSeg.label}」` : '本链起点'}
        {nextSeg ? `；完成后到「${nextSeg.label}」` : '；本链已到末段'}
        。前后关系看顶部主链路（生产链 SHOP-01 开工准备段），本页不另画业务链。
      </p>
      <div role="tabpanel" aria-label="生产准备内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default ProductionReadyWorkspace;
