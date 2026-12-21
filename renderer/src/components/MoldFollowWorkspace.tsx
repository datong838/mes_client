import React, { useState } from 'react';

/**
 * 模具跟进合并页（B105 · 六域同构方案 §2：模具 3 散页宿主合并「模具跟进」一页 3 段，锚 MOLD-01）
 *
 * tooling（A1）/toolingCustody（A2）/toolingLifecycle（A3）是 domainPaths 合法页签页不并；
 * 只并 3 个散页宿主：模具寿命与维修复验 / 模具交接与维护跟进 / 模具退役与再评估。
 */

export interface MoldSegment {
  path: string;
  label: string;
  note: string;
}

export const MOLD_SEGMENTS: readonly MoldSegment[] = [
  { path: '/page/mold-life', label: '寿命与维修复验', note: '模具寿命与维修复验跟进' },
  { path: '/page/tooling-journey', label: '交接与维护跟进', note: '模具交接与维护旅程' },
  { path: '/page/mold-retirement', label: '退役与再评估', note: '模具退役与再评估' },
] as const;

const SEG_MARKS = ['①', '②', '③'];

export function moldIndexOf(route: string): number {
  return MOLD_SEGMENTS.findIndex(
    (segment) => segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface MoldFollowWorkspaceProps {
  initial: string;
  panels: Record<string, React.ReactNode>;
}

export function MoldFollowWorkspace({ initial, panels }: MoldFollowWorkspaceProps): React.ReactElement {
  const startIdx = moldIndexOf(initial) >= 0 ? moldIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: MOLD_SEGMENTS[startIdx].path,
  });
  if (state.route !== initial) {
    const nextIdx = moldIndexOf(initial) >= 0 ? moldIndexOf(initial) : 0;
    setState({ route: initial, active: MOLD_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : MOLD_SEGMENTS[startIdx].path;
  const activeIdx = moldIndexOf(active);
  const prevSeg = activeIdx > 0 ? MOLD_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < MOLD_SEGMENTS.length - 1 ? MOLD_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace mold-follow-workspace" data-testid="mold-follow-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="模具跟进展分段">
        {MOLD_SEGMENTS.map((seg, index) => (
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
        。前后关系看顶部主链路（模具链 MOLD-01 资格段），A 层「模具/保管/生命周期」三页签不受影响。
      </p>
      <div role="tabpanel" aria-label="模具跟进内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default MoldFollowWorkspace;
