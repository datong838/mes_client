// PurchaseOrderLedgerReview.tsx —— N39 · BUY-02 采购单编制与签发
// 只读核对真采购单（4,069 张）与明细（9,209 行）。
// 数据全部来自 /api/tnet/page/purchase-orders 与 /api/tnet/page/purchase-orders/:orderNo；本组件只读，不办理。
import { usePurchaseOrderLedger, describePurchaseOrderLedger } from './usePurchaseOrderLedger';

export default function PurchaseOrderLedgerReview() {
  const s = usePurchaseOrderLedger();
  return (
    <section className="po-ledger-review" data-testid="purchase-order-ledger-review" aria-label="采购单真数据">
      <div className="ui-panel-head">
        <h3>采购单真数据</h3>
      </div>
      <p className="po-ledger-note">{describePurchaseOrderLedger(s)}</p>
      {s.error ? (
        <p className="po-ledger-empty">采购单读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="po-ledger-empty">
          {s.loading ? '正在核对采购单真数据…' : '采购单暂无记录，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="po-ledger-table">
          <thead>
            <tr>
              <th>采购单号</th>
              <th>下单日期</th>
              <th>状态</th>
              <th>行数</th>
              <th>金额(元)</th>
              <th>待定价行</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.orderNo}>
                <td>{r.orderNo}</td>
                <td>{r.orderedOn}</td>
                <td>{r.status}</td>
                <td>{r.lineCount}</td>
                <td>{r.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>{r.pendingLines}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
