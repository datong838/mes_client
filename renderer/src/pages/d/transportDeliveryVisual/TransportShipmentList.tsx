// @ts-nocheck — N32 / WH-05 运输交付的「可承接发货单」核对面板
// 增量新增：只负责承接 WH-04 的真实发货单可核，不改原办理区（运输路线/签收/退回/费用会话）。
// 端面（R22）：列现有发货单（page/shipping），运输/签收/退回/运费暂无记录时如实说明，不补造。
// P09：表上方一句来源说明（只选不重发）；标题与底数句业务化，零记录与口径说明收进折叠「数据说明」。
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
  const [expanded, setExpanded] = useState(false); // 2026-12-21 紧凑化：默认只显示前 8 行，展开看全部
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
    <section className="td-shipment-list" data-testid="transport-shipment-list" aria-label="发货单核对">
      <header className="ui-panel-head">
        <h3>可承接运输的发货单（只读）</h3>
        <span>{nfmt(s.total)} 张</span>
      </header>
      <p className="trip-review-note">以下为可承接运输的真实发货单，本页只选其登记运输，不重复发货。</p>
      {s.rows.length > 0 ? (
        <>
        <table className="td-shipment-table">
          <thead><tr><th>发货单</th><th>客户</th><th>车牌</th><th>数量</th><th>行数</th></tr></thead>
          <tbody>
            {(expanded ? s.rows : s.rows.slice(0, 8)).map((r) => (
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
        {s.rows.length > 8 && (
          <button type="button" className="link td-shipment-toggle" onClick={() => setExpanded((v) => !v)}>
            {expanded ? `收起（默认显示前 8 行）` : `展开全部 ${s.rows.length} 行发货单 ▾`}
          </button>
        )}
        </>
      ) : (
        <p className="trip-review-note">{s.loading ? '正在核对现有发货单…' : s.error ? `读取未完成：${s.error}` : '当前无可核对发货单；没有发货记录时不补造。'}</p>
      )}
      <details className="transport-data-note">
        <summary>数据说明</summary>
        <p className="trip-review-note" role="status">
          {s.loading ? '正在核对现有发货单…' : s.error ? `读取失败：${s.error}` : `现有发货单 ${nfmt(s.total)} 张可查；当前暂无运输登记、签收、退回与费用申请记录，本区只核发货来源。`}
        </p>
        <p className="trip-review-note">发货不等于已运输或已签收；签收不再次扣库存，运输、退回与费用按各自事项另行办理。</p>
      </details>
    </section>
  );
}
