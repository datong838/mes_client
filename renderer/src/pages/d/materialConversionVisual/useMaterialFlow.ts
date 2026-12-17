// useMaterialFlow.ts —— N41 · BUY-03 废铝换棒与转换
// 只读接真端点 /api/tnet/page/material-outbound-list（老库出库 8,482 张、金额 166,950,804.95 元）、
// /api/tnet/page/material-inbound-list（入库 4,610 张、金额 198,410,174.31 元）、
// /api/tnet/material-requisition/list（领料单 4,328 张，direction=head）。
// 转换批次/归属表 material_conversion_batch / attribution 全 0，没有专表。只读，不写任何业务状态。
import { useEffect, useState } from 'react';

export interface MaterialFlowRow {
  no: string;
  on: string;
  qty: number;
  label: string;
}

export interface MaterialFlowState {
  loading: boolean;
  error: string;
  outboundTotal: number;
  outboundAmount: number;
  outboundReturns: number;
  inboundTotal: number;
  inboundAmount: number;
  inboundReturns: number;
  requisitionTotal: number;
  outboundRows: MaterialFlowRow[];
}

const EMPTY: MaterialFlowState = {
  loading: true,
  error: '',
  outboundTotal: 0,
  outboundAmount: 0,
  outboundReturns: 0,
  inboundTotal: 0,
  inboundAmount: 0,
  inboundReturns: 0,
  requisitionTotal: 0,
  outboundRows: [],
};

export function describeMaterialFlow(s: MaterialFlowState): string {
  if (s.loading) return '正在核对原物料流转真数据…';
  if (s.error) return `原物料流转读取失败：${s.error}`;
  return `老库出库 ${s.outboundTotal.toLocaleString('zh-CN')} 张（金额 ${s.outboundAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 元、退货 ${s.outboundReturns}）、`
    + `入库 ${s.inboundTotal.toLocaleString('zh-CN')} 张（金额 ${s.inboundAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 元、退货 ${s.inboundReturns}）、`
    + `领料单 ${s.requisitionTotal.toLocaleString('zh-CN')} 张；转换批次/归属专表 0 行。`;
}

export function useMaterialFlow(): MaterialFlowState {
  const [s, setS] = useState<MaterialFlowState>(EMPTY);
  useEffect(() => {
    let alive = true;
    const get = (url: string) =>
      fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/page/material-outbound-list?pageSize=4'),
      get('/api/tnet/page/material-inbound-list?pageSize=1'),
      get('/api/tnet/material-requisition/list?pageSize=1'),
    ])
      .then(([a, b, c]: any[]) => {
        if (!alive) return;
        const outs = Array.isArray(a?.items) ? a.items : [];
        setS({
          loading: false,
          error: '',
          outboundTotal: Number(a?.total ?? 0),
          outboundAmount: Number(a?.amountTotal ?? 0),
          outboundReturns: Number(a?.returnCount ?? 0),
          inboundTotal: Number(b?.total ?? 0),
          inboundAmount: Number(b?.amountTotal ?? 0),
          inboundReturns: Number(b?.returnCount ?? 0),
          requisitionTotal: Number(c?.total ?? 0),
          outboundRows: outs.map((r: any) => ({
            no: String(r?.outboundNo ?? ''),
            on: String(r?.pickedOn ?? ''),
            qty: Number(r?.amount ?? 0),
            label: String(r?.typeName ?? ''),
          })),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
