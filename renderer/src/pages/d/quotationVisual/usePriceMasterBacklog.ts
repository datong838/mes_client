// usePriceMasterBacklog.ts —— 报价页的「价格主数据真实口径」（2026-12-10 Q27）
//
// 报价页 0 次请求，报价单号/客户/价格全是视觉稿。库里真实存在的是价格主数据：
//   temp_pmPrice 3,036（产品价格）/ temp_pmPricePass 15,933（审核通过价）/ sailprice 74（销售价）
// 但**没有「客户报价单」表**——报价单据本身无法复原，只能作为本地对照。
import { useEffect, useState } from 'react';

export interface PriceBacklog {
  loading: boolean;
  error: string;
  productPrice: number;
  approvedPrice: number;
  salePrice: number;
}

const EMPTY: PriceBacklog = { loading: true, error: '', productPrice: 0, approvedPrice: 0, salePrice: 0 };

export function usePriceMasterBacklog(): PriceBacklog {
  const [s, setS] = useState<PriceBacklog>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/price-master-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        setS({
          loading: false,
          error: '',
          productPrice: Number(d?.summary?.productPrice ?? 0),
          approvedPrice: Number(d?.summary?.approvedPrice ?? 0),
          salePrice: Number(d?.summary?.salePrice ?? 0),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}
