// useRecoveryBacklog.ts —— 恢复生产页的「真实边界」（2026-12-10 Q25）
//
// 为什么需要：recoveryVisual 两个工作区（恢复生产安排 / 恢复生产任务）都是 0 次请求的视觉稿，
// 页面上「把本次5支排成3支与2支」「恢复10支」这类数字全是 fixture。
//
// 真数据能拿到的只有三样，全部如实展示：
//   · 待排余量：production-remainder 11,149 单 / 6,924,064 kg（约 6,924 吨）
//   · 欠料（负结存）：warehouseJourney?negative=1 → 41 条
//   · 派工/恢复记录：production/demands summary.allocatedGroups = 0（新实体里一条都没有）
//
// 最后一条是关键：库里没有任何「恢复/重排」动作记录，所以页面的恢复案例只能是本地对照，
// 必须在页头写清，不能让人以为恢复过多少单。
import { useEffect, useState } from 'react';

export interface RecoveryBacklog {
  loading: boolean;
  error: string;
  remainderOrders: number;
  remainderKg: number;
  shortage: number;
  allocatedGroups: number;
  pendingGroups: number;
}

const EMPTY: RecoveryBacklog = {
  loading: true, error: '', remainderOrders: 0, remainderKg: 0,
  shortage: 0, allocatedGroups: 0, pendingGroups: 0,
};

const get = (url: string) =>
  fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));

export function useRecoveryBacklog(): RecoveryBacklog {
  const [s, setS] = useState<RecoveryBacklog>(EMPTY);
  useEffect(() => {
    let alive = true;
    Promise.all([
      get('/api/tnet/production-remainder?pageSize=1'),
      get('/api/tnet/page/warehouseJourney?negative=1&pageSize=1'),
      get('/api/tnet/production/demands?pageSize=1'),
    ])
      .then(([rem, wh, dem]) => {
        if (!alive) return;
        setS({
          loading: false,
          error: '',
          remainderOrders: Number(rem?.summary?.orders ?? 0),
          remainderKg: Number(rem?.summary?.remainderQty ?? 0),
          shortage: Number(wh?.total ?? 0),
          allocatedGroups: Number(dem?.summary?.allocatedGroups ?? 0),
          pendingGroups: Number(dem?.summary?.pendingGroups ?? 0),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
