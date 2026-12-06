// @ts-nocheck — 视觉稿通用件移植（八十三节）
import React from 'react';
import './pager.css';

// 列表分页条：上一页 / 页码（首末页 + 当前前后各一，中间省略）/ 下一页。
// 只负责显示与回调，页码本身由调用方持有；切页时是否联动选中由调用方决定。
export default function Pager({ page, pages, onChange, total, unit = '条', size, label = '列表分页' }) {
  const list = [];
  const push = value => list.push(value);
  if (pages <= 7) {
    for (let i = 1; i <= pages; i += 1) push(i);
  } else {
    push(1);
    if (page > 3) push('…');
    for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i += 1) push(i);
    if (page < pages - 2) push('…');
    push(pages);
  }
  return <div className="pager" role="group" aria-label={label}>
    <button type="button" className="pager-step" disabled={page <= 1} onClick={() => onChange(page - 1)}>上一页</button>
    <div className="pager-nums">
      {list.map((item, index) => item === '…'
        ? <span className="pager-gap" key={`gap-${index}`} aria-hidden="true">…</span>
        : <button type="button" key={item} className={`pager-num${item === page ? ' is-current' : ''}`} aria-current={item === page ? 'page' : undefined} onClick={() => onChange(item)}>{item}</button>)}
    </div>
    <span className="pager-page">第 {page} / {pages} 页</span>
    <button type="button" className="pager-step" disabled={page >= pages} onClick={() => onChange(page + 1)}>下一页</button>
    <span className="pager-meta">{total !== undefined ? `共 ${total} ${unit}` : ''}{size ? ` · 每页 ${size} ${unit}` : ''}</span>
  </div>;
}
