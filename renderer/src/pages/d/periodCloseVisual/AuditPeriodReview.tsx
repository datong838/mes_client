// AuditPeriodReview.tsx —— N42 · FIN-06 期间结账与受控更正
// 只读核对真会计期间（kjqj 84 个，结账标志全 0）与有盘点/入库真数的期间。
// 数据全部来自 /api/tnet/page/periodReopen；本组件只读，不办理结账。
import { usePeriodReopen, describePeriodReopen, activePeriodRows } from './usePeriodReopen';

export default function AuditPeriodReview() {
  const s = usePeriodReopen();
  const rows = activePeriodRows(s).slice(0, 12);
  return (
    <section className="pc-period-review" data-testid="period-audit-review" aria-label="真会计期间与盘点入库真数">
      <div className="ui-panel-head">
        <h3>现有会计期间与盘点 / 入库真数</h3>
      </div>
      <p className="pc-period-note">{describePeriodReopen(s)}</p>
      {s.error ? (
        <p className="pc-period-empty">会计期间读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : rows.length === 0 ? (
        <p className="pc-period-empty">
          {s.loading
            ? '正在核对会计期间…'
            : '所查期间暂无有盘点或入库真数的月份；现有数据 84 个期间结账标志全 0，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="pc-period-table">
          <thead>
            <tr>
              <th>会计期间</th>
              <th>状态</th>
              <th>盘点行</th>
              <th>盘点金额</th>
              <th>入库单</th>
              <th>入库金额</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.period}>
                <td>{r.periodLabel}</td>
                <td>{r.closed ? '已结账' : r.status === 'RECEIPT_ONLY' ? '仅有入库' : r.status === 'COUNT_ONLY' ? '仅有盘点' : '无记录'}</td>
                <td>{r.countLines}</td>
                <td>{r.countAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>{r.receiptOrders}</td>
                <td>{r.receiptAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {s.note ? <p className="pc-period-foot">{s.note}</p> : null}
    </section>
  );
}
