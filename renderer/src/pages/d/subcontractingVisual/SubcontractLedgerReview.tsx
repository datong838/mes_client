// SubcontractLedgerReview.tsx —— N40 · BUY-03 委外协议与交接
// 只读核对真委外加工单（1,296 张）、委外单（2,029 张）与发出单（1,697 张）。
// 数据全部来自 /api/tnet/page/subcontract-bill、/subcontract-journey、/subcontract/dispatch/list；本组件只读，不办理。
import { useSubcontractLedger, describeSubcontractLedger } from './useSubcontractLedger';

export default function SubcontractLedgerReview() {
  const s = useSubcontractLedger();
  const cells: { k: string; v: string }[] = [
    { k: '委外加工单', v: s.bills.toLocaleString('zh-CN') },
    { k: '金额(元)', v: s.amountTotal.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) },
    { k: '委外单', v: s.journeyTotal.toLocaleString('zh-CN') },
    { k: '发出单', v: s.dispatchTotal.toLocaleString('zh-CN') },
  ];
  return (
    <section className="sub-ledger-review" data-testid="subcontract-ledger-review" aria-label="委外协议与交接真数据">
      <div className="ui-panel-head">
        <h3>委外协议与交接真数据</h3>
      </div>
      <p className="sub-ledger-note">{describeSubcontractLedger(s)}</p>
      {s.error ? (
        <p className="sub-ledger-empty">委外协议与交接读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : (
        <>
          <div className="sub-ledger-grid">
            {cells.map((r) => (
              <div key={r.k} className="sub-ledger-cell">
                <small>{r.k}</small>
                <strong>{r.v}</strong>
              </div>
            ))}
          </div>
          {s.billRows.length > 0 ? (
            <table className="sub-ledger-table">
              <thead>
                <tr>
                  <th>加工单号</th>
                  <th>客户</th>
                  <th>单据日期</th>
                  <th>金额(元)</th>
                </tr>
              </thead>
              <tbody>
                {s.billRows.map((r) => (
                  <tr key={r.billNo}>
                    <td>{r.billNo}</td>
                    <td>{r.customerName}</td>
                    <td>{r.billDate}</td>
                    <td>{r.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </>
      )}
    </section>
  );
}
