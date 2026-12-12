// 通用「一行真数」摘要（2026-12-10 · 10 页接线 W3）
// 设计规范/工作区型页面本身不接列表，但「老库到底有没有、有多少」是真实的。
// 用一个 hook 统一取数，页面只在现有提示位插一行文字，不新增区块、不改版式。
import {useEffect, useState} from 'react';

export interface TnetSummary {
  loading: boolean;
  text: string;
  error: string;
}

/**
 * @param url   要读的端点（已带查询串）
 * @param pick  从响应里算出一句话（必须只用真实字段，缺值写"未给"）
 */
export function useTnetSummary(url: string, pick: (d: any) => string): TnetSummary {
  const [s, setS] = useState<TnetSummary>({loading: true, text: '', error: ''});
  useEffect(() => {
    let alive = true;
    fetch(url)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d: any) => { if (alive) setS({loading: false, text: pick(d), error: ''}); })
      .catch((e: any) => { if (alive) setS({loading: false, text: '', error: String(e.message || e)}); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);
  return s;
}
