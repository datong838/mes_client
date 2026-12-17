// ReceivingLedgerReview.tsx —— N28 · WH-01 暂收实收与计价
// 只读核对真收货单（4,610 张、明细 9,808 行、批次 6,413 个）与入库单金额/退货/缺价队列。
// 数据全部来自 /api/tnet/page/receiving-summary 与 /api/tnet/page/material-inbound-list；本组件只读，不办理。
import { useReceivingLedger, describeReceivingLedger } from './useReceivingLedger';

export default function ReceivingLedgerReview() {
  const s = useReceivingLedger();
  return (
    <section className="rc-ledger-review" data-testid="receiving-ledger-review" aria-label="收货真数据">
      <div className="ui-panel-head">
        <h3>收货与入库真数据</h3>
      </div>
      <p className="rc-ledger-note">{describeReceivingLedger(s)}</p>
      {s.error ? (
        <p className="rc-ledger-empty">收货真数据读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="rc-ledger-empty">
          {s.loading ? '正在核对收货真数据…' : '入库单暂无记录，本页不展示此类条目。'}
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
    </section>
  );
}
