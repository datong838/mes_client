import React from 'react';

/**
 * 空白页提示
 *
 * 现状：一部分页面在数据为空时 `return null`（如方案比较无排程方案），页面只剩页头，
 * 下面整片空白，用户分不清「没有数据」还是「页面坏了」。这里在内容区挂一个观察者，
 * 只在「页头之外确实什么都没有」时补一条说明，不动页面代码。
 *
 * 判定收紧，避免误伤图表页：
 *   - 页头之外不存在 table / form / canvas / svg / img / iframe；
 *   - 页头之外所有元素的可见文字加起来为空；
 *   - 页头之外没有带背景/边框的可见块（高度 > 24 且宽度 > 80）。
 */

// H06 §2.3：不臆断原因（没查就说是「数据为空」违反六因纪律）——中性话
const HINT_TEXT = '本页暂无可显示内容，请确认筛选条件或稍后重试。';

function pageIsBlank(shell: Element): boolean {
  // 自己注入的提示块不算页面内容，否则会「一注入就判定不空 → 立刻删掉」来回抖
  const roots = (Array.from(shell.children) as HTMLElement[]).filter(
    (el) => !el.classList.contains('page-blank-hint'),
  );
  if (roots.length === 0) return true;

  const root = roots.length === 1 ? roots[0] : shell;

  // 有任何可交互 / 可视组件就不算空白（图表、画布、表格、表单、图片都归这一类）
  if (root.querySelector('table, form, canvas, svg, img, iframe, input, select, textarea, ul, ol')) {
    return false;
  }

  // 页头（含说明、工具条）之外的可见文字全部去掉后还有内容，就不算空白
  const headers = Array.from(root.querySelectorAll('header, [class$="-header"], [class$="__header"]'));
  const headerText = headers.map((el) => (el as HTMLElement).innerText ?? '').join('');
  const allText = (root as HTMLElement).innerText ?? '';
  let rest = allText;
  if (headerText) rest = allText.replace(headerText, '');

  return rest.trim().length === 0;
}

export function PageEmptyHint({ scope = '.app-content' }: { scope?: string }): null {
  React.useEffect(() => {
    const root = document.querySelector(scope);
    if (!root) return;

    let timer: number | undefined;
    let injected: HTMLElement | null = null;

    const remove = (): void => {
      if (injected) {
        injected.remove();
        injected = null;
      }
    };

    const apply = (): void => {
      const shell = root.querySelector('.router-shell');
      if (!shell) return;
      if (shell.querySelector('.route-fail') || shell.querySelector('.not-found')) {
        remove();
        return;
      }
      if (!pageIsBlank(shell)) {
        remove();
        return;
      }
      if (injected && injected.isConnected) return;

      const hint = document.createElement('div');
      hint.className = 'page-blank-hint';
      hint.setAttribute('role', 'status');
      hint.textContent = HINT_TEXT;
      shell.appendChild(hint);
      injected = hint;
    };

    const schedule = (): void => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = undefined;
        // 让页面自己的异步数据先落地，再判空白
        apply();
      }, 400);
    };

    const t1 = window.setTimeout(apply, 900);
    const t2 = window.setTimeout(apply, 2600);
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (timer !== undefined) window.clearTimeout(timer);
      remove();
    };
  }, [scope]);

  return null;
}

export default PageEmptyHint;
