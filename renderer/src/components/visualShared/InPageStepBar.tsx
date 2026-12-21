import React, { useState } from 'react';

/**
 * 4 段可点步骤条（B112 · P1 裁定 A：7 页节点条补 4 段可点，R35 甲档）
 * 序号+名称+括注（hint），默认第 ① 段；点段只切选中态（页内高亮），390 自动折行。
 * 对齐口径：每段 name/hint 取自页面既有 *_NODE_STEPS 定义（不新增业务结论）。
 */
export interface StepBarItem {
  no: number;
  label: string;
  hint?: string;
}

// 括注清洗：NODE_STEPS 的 hint 是旧节点条 data，含域编号/字段名/表名/内部口径词——按业务话展示（P34/P35 禁词测试口径）
function cleanHint(text?: string): string {
  if (!text) return '';
  return text
    .replace(/[A-Z]{2,}-\d+/g, '').replace(/\b[A-Z]{3,}\b/g, '')
    .replace(/[a-z]+_[a-z_]+/g, '')
    .replace(/新库|占位|口径/g, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/\s+/g, ' ').trim();
}

export function InPageStepBar({ steps, label = '本页办理环节', active: activeProp, onSelect }: {
  steps: readonly StepBarItem[];
  label?: string;
  /** 受控选中段（0 起）：由页面按当前办理事项/页签派生，步骤条不再自己记选中态 */
  active?: number;
  /** 点某段时由页面决定跳到哪件事；不传则只在步骤条内部高亮 */
  onSelect?: (index: number) => void;
}) {
  const [inner, setInner] = useState<number>(0);
  const active = typeof activeProp === 'number' ? activeProp : inner;
  return (
    <nav className="compact-tabs node-step-bar" role="tablist" aria-label={label} data-testid="inpage-step-bar">
      {steps.map((s, i) => (
        <button
          key={s.no}
          type="button"
          role="tab"
          aria-selected={active === i}
          onClick={() => { if (onSelect) onSelect(i); else setInner(i); }}
        >
          <strong>{i + 1}. {s.label}</strong>
          {s.hint && <small>{cleanHint(s.hint)}</small>}
        </button>
      ))}
    </nav>
  );
}

export default InPageStepBar;
