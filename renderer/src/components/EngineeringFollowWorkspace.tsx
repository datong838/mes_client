import React, { useState } from 'react';

/**
 * 工程跟进合并页（F110 · 六域同构方案 §2：工程族 3 散页宿主合并「工程跟进」一页 3 段，锚 ENG-01）
 *
 * 只并 3 个散页宿主：客户产品工程档案 / 工程任务路线 / 排模号版本（/engineering/* 三路由）。
 * /page/customer-engineering（客户工程确认协同，销售域 SAL-05 A 层页签）与
 * /page/product-specification、/page/engineering-bundle 等 A 层页签页不受影响。
 */

export interface EngineeringSegment {
  path: string;
  label: string;
  note: string;
}

export const ENGINEERING_SEGMENTS: readonly EngineeringSegment[] = [
  { path: '/engineering/customer-products', label: '客户产品工程档案', note: '客户工程底账与图纸附件' },
  { path: '/engineering/task-route', label: '工程任务路线', note: '工艺路线与用料' },
  { path: '/engineering/design-versions', label: '排模号版本', note: '排模号与规格版本' },
] as const;

const SEG_MARKS = ['①', '②', '③'];

export function engineeringIndexOf(route: string): number {
  return ENGINEERING_SEGMENTS.findIndex(
    (segment) => segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface EngineeringFollowWorkspaceProps {
  initial: string;
  panels: Record<string, React.ReactNode>;
}

export function EngineeringFollowWorkspace({ initial, panels }: EngineeringFollowWorkspaceProps): React.ReactElement {
  const startIdx = engineeringIndexOf(initial) >= 0 ? engineeringIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: ENGINEERING_SEGMENTS[startIdx].path,
  });
  if (state.route !== initial) {
    const nextIdx = engineeringIndexOf(initial) >= 0 ? engineeringIndexOf(initial) : 0;
    setState({ route: initial, active: ENGINEERING_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : ENGINEERING_SEGMENTS[startIdx].path;
  const activeIdx = engineeringIndexOf(active);
  const prevSeg = activeIdx > 0 ? ENGINEERING_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < ENGINEERING_SEGMENTS.length - 1 ? ENGINEERING_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace engineering-follow-workspace" data-testid="engineering-follow-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="工程跟进展分段">
        {ENGINEERING_SEGMENTS.map((seg, index) => (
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
        。前后关系看顶部主链路（工程链 ENG-01 规格与参数段），A 层「产品规格/工程包/工程变更」页签不受影响。
      </p>
      <div role="tabpanel" aria-label="工程跟进内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default EngineeringFollowWorkspace;
