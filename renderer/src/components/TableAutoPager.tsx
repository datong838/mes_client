import React from 'react';

/**
 * 表格自动分页（统一分页层）
 *
 * 为什么要做成「通用层」而不是逐页手改：
 * 371 个页面里有 293 个渲染 <table>，其中只有 57 个自带分页。逐页加分页要改
 * 近 240 个文件、每页重写一遍 slice 边界与页码状态，返工风险远大于收益。
 * 这里在内容区挂一个观察者，对所有「行数 > pageSize」的表格做客户端分页：
 *   - 只隐藏行（加 class），不移动、不包裹 React 节点，页面重渲染不会被打断；
 *   - 分页条插在表格（或其滚动容器）之后，不参与 React 的子节点协调；
 *   - 数据异步到达、切 tab 重渲染时，MutationObserver 会重算，页码越界自动回到末页。
 *
 * 页面若已有自己的分页（服务端分页、LiveList、usePagedRows），行数不会超过
 * pageSize，这里自然不介入；确实要关掉的表格加 `data-no-pager` 即可。
 */

const DEFAULT_PAGE_SIZE = 20;

interface TableState {
  page: number;
  pages: number;
  total: number;
}

function isSkipped(table: HTMLTableElement): boolean {
  if (table.hasAttribute('data-no-pager')) return true;
  if (table.closest('[data-no-pager]')) return true;
  // 表内嵌表（行内展开、小计表）不参与分页
  if (table.parentElement?.closest('table')) return true;
  return false;
}

function dataRows(table: HTMLTableElement): HTMLTableRowElement[] {
  const body = table.tBodies[0];
  if (!body) return [];
  const rows = Array.from(body.rows);
  // 单行空态（colSpan 撑满）不算数据行
  if (rows.length === 1 && rows[0].cells.length === 1 && rows[0].cells[0].colSpan > 1) {
    return [];
  }
  return rows;
}

/** 分页条要挂在滚动容器外面，否则会跟着表头一起被裁掉 */
function anchorFor(table: HTMLTableElement): HTMLElement {
  const wrap = table.parentElement;
  if (wrap && wrap !== document.body && wrap.classList) {
    const named = Array.from(wrap.classList).some(
      (c) => c.endsWith('-table-wrap') || c.endsWith('-table-container') || c === 'table-scroll',
    );
    if (named) return wrap;
  }
  return table;
}

function buildPager(state: TableState, size: number, onGo: (page: number) => void): HTMLElement {
  const box = document.createElement('div');
  box.className = 'pager auto-pager';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', '列表分页');

  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'pager-step';
  prev.textContent = '上一页';
  prev.disabled = state.page <= 1;
  prev.addEventListener('click', () => onGo(state.page - 1));

  const nums = document.createElement('div');
  nums.className = 'pager-nums';
  const push = (label: string, target?: number): void => {
    if (target === undefined) {
      const gap = document.createElement('span');
      gap.className = 'pager-gap';
      gap.setAttribute('aria-hidden', 'true');
      gap.textContent = label;
      nums.appendChild(gap);
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pager-num${target === state.page ? ' is-current' : ''}`;
    if (target === state.page) btn.setAttribute('aria-current', 'page');
    btn.textContent = label;
    btn.addEventListener('click', () => onGo(target));
    nums.appendChild(btn);
  };

  if (state.pages <= 7) {
    for (let i = 1; i <= state.pages; i += 1) push(String(i), i);
  } else {
    push('1', 1);
    if (state.page > 3) push('…');
    for (let i = Math.max(2, state.page - 1); i <= Math.min(state.pages - 1, state.page + 1); i += 1) {
      push(String(i), i);
    }
    if (state.page < state.pages - 2) push('…');
    push(String(state.pages), state.pages);
  }

  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'pager-step';
  next.textContent = '下一页';
  next.disabled = state.page >= state.pages;
  next.addEventListener('click', () => onGo(state.page + 1));

  // 页码信息放进 meta：视觉稿的 .pager-page 是隐藏的，光靠页码按钮看不出「第几页」
  const meta = document.createElement('span');
  meta.className = 'pager-meta';
  // F26/P5：与 sales-orders 的 sorder-pager 同一口径「共 N 条 · 本页 M 条」，页码信息保留
  const shown = Math.min(size, state.total - (state.page - 1) * size);
  meta.textContent = `共 ${state.total} 条 · 本页 ${Math.max(0, shown)} 条 · 第 ${state.page} / ${state.pages} 页`;

  box.append(prev, nums, next, meta);
  return box;
}

export interface TableAutoPagerProps {
  /** 每页行数，默认 20（与 LiveList / 视觉稿 pager 口径一致） */
  pageSize?: number;
  /** 观察范围选择器，默认内容区 */
  scope?: string;
}

/**
 * 挂载在内容区里即可，不渲染任何可见节点。
 */
export function TableAutoPager({ pageSize = DEFAULT_PAGE_SIZE, scope = '.app-content' }: TableAutoPagerProps): null {
  React.useEffect(() => {
    const root = document.querySelector(scope);
    if (!root) return;

    const states = new WeakMap<HTMLTableElement, TableState>();
    let applying = false;
    let timer: number | undefined;

    const render = (table: HTMLTableElement): void => {
      const rows = dataRows(table);
      const total = rows.length;
      const anchor = anchorFor(table);
      // 同一表格在 scope 内游离的旧 pager（表格被 React 重建后 anchor 变化）也一并清理，防增殖
      root.querySelectorAll('.auto-pager').forEach((el) => {
        if (el !== anchor.nextElementSibling) el.remove();
      });
      const existing = anchor.nextElementSibling;
      const pagerEl = existing && existing.classList.contains('auto-pager') ? (existing as HTMLElement) : null;

      if (total <= pageSize) {
        rows.forEach((r) => r.classList.remove('is-paged-out'));
        if (pagerEl) pagerEl.remove();
        states.delete(table);
        return;
      }

      const pages = Math.ceil(total / pageSize);
      const prev = states.get(table);
      const page = Math.min(Math.max(1, prev ? prev.page : 1), pages);
      const state: TableState = { page, pages, total };
      states.set(table, state);

      const start = (page - 1) * pageSize;
      rows.forEach((row, index) => {
        row.classList.toggle('is-paged-out', index < start || index >= start + pageSize);
      });

      const go = (target: number): void => {
        const clamped = Math.min(Math.max(1, target), pages);
        states.set(table, { page: clamped, pages, total });
        render(table);
      };

      const fresh = buildPager(state, pageSize, go);
      if (pagerEl) pagerEl.replaceWith(fresh);
      else anchor.insertAdjacentElement('afterend', fresh);
    };

    const apply = (): void => {
      if (applying) return;
      applying = true;
      try {
        const tables = Array.from(root.querySelectorAll('table')) as HTMLTableElement[];
        for (const table of tables) {
          if (isSkipped(table)) continue;
          render(table);
        }
      } finally {
        applying = false;
      }
    };

    const schedule = (): void => {
      if (applying) return;
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = undefined;
        apply();
      }, 80);
    };

    apply();

    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true });

    // 表格首屏数据通常在 networkidle 之后才到；补两次兜底触发
    const t1 = window.setTimeout(apply, 600);
    const t2 = window.setTimeout(apply, 2000);

    return () => {
      observer.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (timer !== undefined) window.clearTimeout(timer);
      // 2026-12-14（P16 §45.9）：卸载时清掉本组件插入的所有 auto-pager。
      // 此前 cleanup 不删：pager 是游离于 React 之外的 DOM 节点，表格被 React 卸载
      // （切 tab）后 pager 仍留在原处；新表格渲染时 anchor.nextElementSibling 查不到
      // 旧 pager → 再插一个 → 分页器增殖（实测切「边界规则」再切回会叠加）。
      root.querySelectorAll('.auto-pager').forEach((el) => el.remove());
    };
  }, [pageSize, scope]);

  return null;
}

export default TableAutoPager;
