// useMaterialFlowBacklog.ts —— 材料转换页的「真实材料流水口径」（2026-12-10 Q26）
//
// 为什么需要：materialConversionVisual 各工作区 0 次请求，页面上「废铝换棒」「转换单」「逐炉正input」
// 全是视觉稿。库里真实能拿到的是材料流水三个口径：
//   材料出库 8,482 张 / 材料入库 4,610 张 / 领料需求 4,328 单
// 但**没有「转换单/炉次」专表**——所以转换案例只能是本地对照，这点必须写在页头。
import { useEffect, useState } from 'react';

export interface MaterialFlow {
  loading: boolean;
  error: string;
  outbound: number;
  inbound: number;
  requisition: number;
}

const EMPTY: MaterialFlow = { loading: true, error: '', outbound: 0, inbound: 0, requisition: 0 };

const get = (url: string) =>
  fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));

export function useMaterialFlowBacklog(): MaterialFlow {
  const [s, setS] = useState<MaterialFlow>(EMPTY);
  useEffect(() => {
    let alive = true;
    Promise.all([
      get('/api/tnet/page/material-outbound-list?pageSize=1'),
      get('/api/tnet/page/material-inbound-list?pageSize=1'),
      get('/api/tnet/material-requisition/list?pageSize=1'),
    ])
      .then(([o, i, r]) => {
        if (!alive) return;
        setS({
          loading: false,
          error: '',
          outbound: Number(o?.total ?? 0),
          inbound: Number(i?.total ?? 0),
          requisition: Number(r?.total ?? 0),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
