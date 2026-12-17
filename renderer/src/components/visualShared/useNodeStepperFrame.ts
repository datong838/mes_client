// 子链路节点条的只读外框辅助：把外框左右对齐到上方主链路条（任意页面/视口同宽），
// 并读取主链路当前段位（隶属主干第 N 段 · 名称）。不改业务状态、不发请求。
import { useEffect, useRef, useState } from 'react';

export function useNodeStepperFrame(steps: unknown) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const align = () => {
      const target = document.querySelector('.bcn-groups') || document.querySelector('.app-content');
      if (!target) return;
      const tr = target.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      if (!tr.width || !er.width) return;
      const cs = getComputedStyle(el);
      const curML = parseFloat(cs.marginLeft) || 0;
      const curMR = parseFloat(cs.marginRight) || 0;
      const dxL = er.left - tr.left;
      const dxR = tr.right - er.right;
      if (Math.abs(dxL) > 0.5) el.style.marginLeft = `${curML - dxL}px`;
      if (Math.abs(dxR) > 0.5) el.style.marginRight = `${curMR - dxR}px`;
    };
    align();
    const t = window.setTimeout(align, 80);
    window.addEventListener('resize', align);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(align) : null;
    const target = document.querySelector('.bcn-groups') || document.querySelector('.app-content');
    if (ro && target) ro.observe(target);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', align);
      if (ro) ro.disconnect();
    };
  }, []);

  const [segmentText, setSegmentText] = useState('');
  useEffect(() => {
    const read = () => {
      const g = document.querySelector('.bcn-groups');
      setSegmentText(g?.getAttribute('data-chain-segment') || '');
    };
    read();
    const t = window.setTimeout(read, 120);
    window.addEventListener('hashchange', read);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('hashchange', read);
    };
  }, [steps]);

  return { frameRef: ref, segmentText };
}
