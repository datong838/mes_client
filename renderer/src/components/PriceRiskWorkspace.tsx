import React, { useState } from 'react';

/**
 * 价格风险与资金计划合并页（B106 · 资金与核销域方案 §3，LedgerWorkspace 样板）
 *
 * 铝价套保族 4 页（铝锭价格/套保当日收盘整理/期间资金计划/期间重开）此前各占一条路由
 * （页内跨页页签四跳四）；合并为一页 4 段，锚 FIN-07（价格敞口套保与资金计划段）。
 * fund-plan-preview 归属随族内聚定案 finance（X09-2 疑点闭环）。
 */

export interface PriceSegment {
  path: string;
  label: string;
  note: string;
}

export const PRICE_SEGMENTS: readonly PriceSegment[] = [
  { path: '/finance/aluminium-price', label: '铝价行情观察', note: '铝锭价格行情' },
  { path: '/finance/hedge-closing', label: '套保当日收盘', note: '套保当日收盘整理' },
  { path: '/page/fund-plan-preview', label: '期间资金计划', note: '期间资金计划预览' },
  { path: '/page/period-reopen', label: '期间重开', note: '关账后期间重开' },
] as const;

const SEG_MARKS = ['①', '②', '③', '④'];

export function priceIndexOf(route: string): number {
  return PRICE_SEGMENTS.findIndex(
    (segment) =>
      segment.path === route ||
      segment.path.split('/').pop() === route ||
      (route === 'aluminium-price' && segment.path === '/finance/aluminium-price'),
  );
}

export interface PriceRiskWorkspaceProps {
  initial: string;
  panels: Record<string, React.ReactNode>;
}

export function PriceRiskWorkspace({ initial, panels }: PriceRiskWorkspaceProps): React.ReactElement {
  const startIdx = priceIndexOf(initial) >= 0 ? priceIndexOf(initial) : 0;
  const [state, setState] = useState<{ route: string; active: string }>({
    route: initial,
    active: PRICE_SEGMENTS[startIdx].path,
  });
  if (state.route !== initial) {
    const nextIdx = priceIndexOf(initial) >= 0 ? priceIndexOf(initial) : 0;
    setState({ route: initial, active: PRICE_SEGMENTS[nextIdx].path });
  }
  const active = state.route === initial ? state.active : PRICE_SEGMENTS[startIdx].path;
  const activeIdx = priceIndexOf(active);
  const prevSeg = activeIdx > 0 ? PRICE_SEGMENTS[activeIdx - 1] : null;
  const nextSeg = activeIdx >= 0 && activeIdx < PRICE_SEGMENTS.length - 1 ? PRICE_SEGMENTS[activeIdx + 1] : null;

  return (
    <div className="ledger-workspace price-risk-workspace" data-testid="price-risk-workspace" data-ledger-active={active}>
      <div className="compact-tabs ledger-tabs ledger-sub-tabs" role="tablist" aria-label="价格风险分段">
        {PRICE_SEGMENTS.map((seg, index) => (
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
      <div className="ledger-chain-links">
        <span className="ledger-chain-note">
          {prevSeg ? `上一段「${prevSeg.label}」` : '本链起点'}
          {nextSeg ? `；完成后到「${nextSeg.label}」` : '；本链已到末段'}
          。前后关系看顶部主链路（资金链 FIN-07 价格风险段），本页不另画业务链。
        </span>
        <a href="#/page/price-risk-plan">本段办理入口：价格敞口与资金计划 →</a>
        <a href="#/page/period-close">办理完成后：期间结账与受控更正 →</a>
      </div>
      <div role="tabpanel" aria-label="价格风险内容">
        {panels[active] ?? null}
      </div>
    </div>
  );
}

export default PriceRiskWorkspace;
