// @ts-nocheck — N32 / WH-05 运输交付的「真发货单」核对面板
// 增量新增：只负责承接 WH-04 的真发货单可核，不改原办理区（运输路线/签收/退回/费用合成会话）。
// 端面（R22）：列真发货单（page/shipping），运输/签收/退回/运费新库全 0 时如实说明，不补造。
import React, { useEffect, useState } from 'react';

interface ShipRow {
  docNo: string;
  shipDate: string;
  customerName: string;
  carNo: string;
  qty: number;
  weightKg: number;
  lineCount: number;
}

const EMPTY = { loading: true, error: '', rows: [] as ShipRow[], total: 0 };
const nfmt = (v: number) => Number(v || 0).toLocaleString('zh-CN');

export default function TransportShipmentList() {
  const [s, setS] = useState(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/shipping?page=1&pageSize=20', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (alive) setS({ loading: false, error: '', rows: d?.items || [], total: Number(d?.total || 0) });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return (
    <section className="td-shipment-list" data-testid="transport-shipment-list" aria-label="真发货单核对">
      <header className="ui-panel-head">
        <h3>承接发货（真实发货单，只读）</h3>
        <span>{nfmt(s.total)} 张</span>
      </header>
      <p className="trip-review-note" role="status">
        {s.loading ? '正在核对真实发货单…' : s.error ? `读取失败：${s.error}` : `销售发货单 ${nfmt(s.total)} 张可查；运输单、签收、退回与运费费用在新库全 0，本区只核发货来源。`}
      </p>
      {s.rows.length > 0 ? (
        <table className="td-shipment-table">
          <thead><tr><th>发货单</th><th>客户</th><th>车牌</th><th>数量</th><th>行数</th></tr></thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.docNo}>
                <td>{r.docNo || '来源缺失'}</td>
                <td>{r.customerName || '来源缺失'}</td>
                <td>{r.carNo || '—'}</td>
                <td>{nfmt(r.qty)} {r.weightKg ? `/ ${nfmt(r.weightKg)}kg` : ''}</td>
                <td>{nfmt(r.lineCount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="trip-review-note">{s.loading ? '正在读取发货单…' : s.error ? `读取未完成：${s.error}` : '当前无可核对发货单。delivery 无记录时不补造。'}</p>
      )}
      <p className="trip-review-note">发货不等于已运输或已签收；签收不再扣库存，运输/退回/费用按各自端面另行办理。</p>
    </section>
  );
}
