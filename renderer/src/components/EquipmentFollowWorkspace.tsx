import React, { useState } from 'react';

/**
 * 设备跟进与台账合并页（B103 · 设备与资源域方案 §4，G-WH-1 方向 A 样板）
 *
 * 背景：设备台账与部门分布 / 设备维修与复验跟进 / 设备任务路线 三页此前各占一条路由
 * （/page/ 视觉版 + /equipment/ hash 版双形态），页内跨页页签点一下就是整页跳转，
 * 且 hash 版挂 main 专项办理页（special banner + cur=no——X09 同模式挂错链）。
 *
 * 方案：
 *   · 三段合并为一页「设备跟进与台账」：台账与部门分布 → 维修与复验跟进 → 任务路线；
 *   · 点分段只切本页内容（setState）不改路由；主链锚 EQ-02（跟进发生在维修段）；
 *   · 撤跨页页签组与自写「设备链」小链（前后关系交给顶部主链路）；
 *   · 挂错链顺带修复：special banner 消失；
 *   · equipment-availability（C1）已显式映射 equipment——合并后归段不再单独存在。
 */

export interface EquipSegment {
  path: string;
  label: string;
  note: string;
}

export const EQUIP_SEGMENTS: readonly EquipSegment[] = [
  { path: '/equipment/ledger', label: '台账与部门分布', note: '设备台账按部门分布核对' },
  { path: '/equipment/maintenance-journey', label: '维修与复验跟进', note: '报障维修与复验旅程' },
  { path: '/equipment/task-route', label: '任务路线', note: '设备维护与现场数据任务' },
] as const;

const SEG_MARKS = ['①', '②', '③'];

export function equipIndexOf(route: string): number {
  return EQUIP_SEGMENTS.findIndex(
    (segment) =>
      segment.path === route ||
      segment.path.split('/').pop() === route ||
      // /page/ 视觉版路由名（equipment-availability / maintenance-journey / equipment-task-route）也认
      (route === 'equipment-availability' && segment.path === '/equipment/ledger') ||
      (route === 'maintenance-journey' && segment.path === '/equipment/maintenance-journey') ||
      (route === 'equipment-task-route' && segment.path === '/equipment/task-route'),
  );
}

export interface EquipmentFollowWorkspaceProps {
  initial: string;
  panels: Record<string, React.ReactNode>;
}

export function EquipmentFollowWorkspace({ initial, panels }: EquipmentFollowWorkspaceProps): React.ReactElement {
  const startIdx = equipIndexOf(initial) >= 0 ? equipIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: EQUIP_SEGMENTS[startIdx].path,
  });
  if (state.route !== initial) {
    const nextIdx = equipIndexOf(initial) >= 0 ? equipIndexOf(initial) : 0;
    setState({ route: initial, active: EQUIP_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : EQUIP_SEGMENTS[startIdx].path;
  const activeIdx = equipIndexOf(active);
  const prevSeg = activeIdx > 0 ? EQUIP_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < EQUIP_SEGMENTS.length - 1 ? EQUIP_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace equipment-follow-workspace" data-testid="equipment-follow-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="设备跟进分段">
        {EQUIP_SEGMENTS.map((seg, index) => (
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
        。前后关系看顶部主链路（设备链 EQ-02 维修段），本页不另画业务链。
      </p>
      <div role="tabpanel" aria-label="设备跟进内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default EquipmentFollowWorkspace;
