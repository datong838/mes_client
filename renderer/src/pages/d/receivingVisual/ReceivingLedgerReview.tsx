// ReceivingLedgerReview.tsx —— N28 / P07 · WH-01 暂收实收与计价
// 只读核对现有收货记录与入库单金额/退货/待定价队列；数据来自 /api/tnet/page/receiving-summary 与 material-inbound-list。
// P07：标题与说明改业务话；底数收进折叠「数据说明」，措辞业务化。
import { useReceivingLedger, describeReceivingLedger } from './useReceivingLedger';

export default function ReceivingLedgerReview() {
  const s = useReceivingLedger();
  return (
    <section className="rc-ledger-review" data-testid="receiving-ledger-review" aria-label="收货与入库记录">
      <div className="ui-panel-head">
        <h3>收货与入库记录（只读核对）</h3>
      </div>
      <p className="rc-ledger-note">按入库单号、供应商与收货日期核对现有入库记录，核对口径见下方数据说明。</p>
      {s.error ? (
        <p className="rc-ledger-empty">收货记录读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="rc-ledger-empty">
          {s.loading ? '正在核对现有收货记录…' : '入库单暂无记录，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="rc-ledger-table">
          <thead>
            <tr>
              <th>入库单号</th>
              <th>供应商</th>
              <th>收货日期</th>
              <th>金额(元)</th>
              <th>行数</th>
              <th>退货</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.inboundNo}>
                <td>{r.inboundNo}</td>
                <td>{r.supplierName}</td>
                <td>{r.receivedOn}</td>
                <td>{r.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>{r.lineCount}</td>
                <td>{r.isReturn ? '是' : '否'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <details className="rc-ledger-data">
        <summary>数据说明</summary>
        <p className="rc-ledger-note">{describeReceivingLedger(s)}</p>
      </details>
    </section>
  );
}
