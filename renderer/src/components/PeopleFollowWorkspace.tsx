import React, { useState } from 'react';

/**
 * 人事跟进合并页（F109 · 六域同构方案 §2：人事 2 散页宿主合并「人事跟进」一页 2 段，锚 HR-01）
 *
 * 只并 2 个散页宿主：人员任职与资格（people-qualifications）/ 岗位调动历史（personnel-history）。
 * A 层 people 域页签页（people / payroll-calculation / payroll-settlement）不受影响。
 */

export interface PeopleSegment {
  path: string;
  label: string;
  note: string;
}

export const PEOPLE_SEGMENTS: readonly PeopleSegment[] = [
  { path: '/page/people-qualifications', label: '任职与资格', note: '人员任职与资格登记' },
  { path: '/page/personnel-history', label: '岗位调动历史', note: '岗位调动历史跟进' },
] as const;

const SEG_MARKS = ['①', '②'];

export function peopleIndexOf(route: string): number {
  return PEOPLE_SEGMENTS.findIndex(
    (segment) => segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface PeopleFollowWorkspaceProps {
  initial: string;
  panels: Record<string, React.ReactNode>;
}

export function PeopleFollowWorkspace({ initial, panels }: PeopleFollowWorkspaceProps): React.ReactElement {
  const startIdx = peopleIndexOf(initial) >= 0 ? peopleIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: PEOPLE_SEGMENTS[startIdx].path,
  });
  if (state.route !== initial) {
    const nextIdx = peopleIndexOf(initial) >= 0 ? peopleIndexOf(initial) : 0;
    setState({ route: initial, active: PEOPLE_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : PEOPLE_SEGMENTS[startIdx].path;
  const activeIdx = peopleIndexOf(active);
  const prevSeg = activeIdx > 0 ? PEOPLE_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < PEOPLE_SEGMENTS.length - 1 ? PEOPLE_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace people-follow-workspace" data-testid="people-follow-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="人事跟进展分段">
        {PEOPLE_SEGMENTS.map((seg, index) => (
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
        。前后关系看顶部主链路（人事链 HR-01 任职与资格段），A 层「人员资料/薪资计算/薪资结算」三页签不受影响。
      </p>
      <div role="tabpanel" aria-label="人事跟进内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default PeopleFollowWorkspace;
