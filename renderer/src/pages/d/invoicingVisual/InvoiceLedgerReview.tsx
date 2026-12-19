// InvoiceLedgerReview.tsx —— N44 · FIN-02 税票登记与期间审核
// 只读核对真税票（老库 10,174 张）与期间口径（可开票账单明细 102,699 行、税票行 0）。
// 数据全部来自 /api/tnet/page/invoicing-summary、/invoicing/invoices、/invoiceHistory；本组件只读，不办理。
import { useInvoiceLedger, describeInvoiceLedger } from './useInvoiceLedger';

export default function InvoiceLedgerReview() {
  const s = useInvoiceLedger();
  const cells: { k: string; v: string }[] = [
    { k: '税票行', v: s.invoiceLines.toLocaleString('zh-CN') },
    { k: '用票范围核对', v: s.coverageControls.toLocaleString('zh-CN') },
    { k: '会计期间', v: s.periods.toLocaleString('zh-CN') },
    { k: '可开票账单明细', v: s.billLines.toLocaleString('zh-CN') },
  ];
  return (
    <section className="inv2-ledger-review" data-testid="invoice-ledger-review" aria-label="税票与期间真数据">
      <div className="ui-panel-head">
        <h3>税票与期间真数据</h3>
      </div>
      <p className="inv2-ledger-note">{describeInvoiceLedger(s)}</p>
      {s.error ? (
        <p className="inv2-ledger-empty">税票与期间读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : (
        <>
          <div className="inv2-ledger-grid">
            {cells.map((r) => (
              <div key={r.k} className="inv2-ledger-cell">
                <small>{r.k}</small>
                <strong>{r.v}</strong>
              </div>
            ))}
          </div>
          {s.rows.length > 0 ? (
            <table className="inv2-ledger-table">
              <thead>
                <tr>
                  <th>税票号</th>
                  <th>金额(元)</th>
                  <th>行数</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {s.rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.invoiceNo}</td>
                    <td>{r.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>{r.lineCount}</td>
                    <td>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {s.note ? <p className="inv2-ledger-foot">{s.note}</p> : null}
        </>
      )}
    </section>
  );
}
