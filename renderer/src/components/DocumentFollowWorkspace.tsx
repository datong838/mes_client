import React, { useState } from 'react';

/**
 * 文档族合并页「文件与知识跟进」（F106 · 文件与知识域方案 §3，LedgerWorkspace 样板）
 *
 * 背景：文档任务派发 / 文档旅程 / 知识文档清单 三页此前共用一条跨页页签组（/documents/ 前缀互跳），
 * 点一下就是整页跳转（主链随之换装配、页面状态丢），且页内自带「文档链」自写小链。
 *
 * 方案（G-WH-1 方向 A，同仓储/订单/委外/采购/设备族合并）：
 *   · 三页合并为一页，页内按业务序排 3 段：文件旅程 → 岗位知识 → 任务路线；
 *   · 点分段只切本页内容（setState），不改路由、不跳页，顶部主链保持平台链 DOC 段锚稳定；
 *   · 旧路由（/documents/journey 等）仍各自保留并渲染本合并页，按路由决定初始分段；
 *   · 各分段内容沿用原页面组件（embedded 形式：撤掉旧跨页页签与自写文档链），
 *     前后关系交给顶部主链路承载，页内不再画第二套链。
 */
export interface DocumentSegment {
  /** 旧路由（也是分段键） */
  path: string;
  /** 分段显示名（以路由注册名为准） */
  label: string;
  /** 一句话说明（原页面口径，不新增业务结论） */
  note: string;
}

export const DOCUMENT_SEGMENTS: readonly DocumentSegment[] = [
  { path: '/documents/journey', label: '文档旅程', note: '版本链与任务列表按文档流转轨迹看' },
  { path: '/documents/knowledge', label: '知识文档清单', note: '按岗位知识域看现有文档清单' },
  { path: '/documents/task-route', label: '文档任务派发', note: '按文档建任务，写通道已验证' },
] as const;

const SEG_MARKS = ['①', '②', '③'];

export function documentIndexOf(route: string): number {
  return DOCUMENT_SEGMENTS.findIndex((segment) =>
    segment.path === route || segment.path.split('/').pop() === route,
  );
}

export interface DocumentFollowWorkspaceProps {
  /** 路由决定的初始分段（旧路由 path） */
  initial: string;
  /** 各分段内容（由路由层注入原页面组件装配，保持本组件零页面依赖） */
  panels: Record<string, React.ReactNode>;
}

export function DocumentFollowWorkspace({ initial, panels }: DocumentFollowWorkspaceProps): React.ReactElement {
  const startIdx = documentIndexOf(initial) >= 0 ? documentIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: DOCUMENT_SEGMENTS[startIdx].path,
  });
  if (state.route !== initial) {
    const nextIdx = documentIndexOf(initial) >= 0 ? documentIndexOf(initial) : 0;
    setState({ route: initial, active: DOCUMENT_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : DOCUMENT_SEGMENTS[startIdx].path;
  const activeIdx = documentIndexOf(active);
  const prevSeg = activeIdx > 0 ? DOCUMENT_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < DOCUMENT_SEGMENTS.length - 1 ? DOCUMENT_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace document-follow-workspace" data-testid="document-follow-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="文件与知识分段">
        {DOCUMENT_SEGMENTS.map((seg, index) => (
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
        。前后关系看顶部主链路（文件与知识 · 平台治理链 DOC 段），本页不另画业务链。
      </p>
      <div role="tabpanel" aria-label="文件与知识内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default DocumentFollowWorkspace;
