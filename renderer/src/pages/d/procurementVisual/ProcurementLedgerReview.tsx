// ProcurementLedgerReview.tsx —— N38 · BUY-01 需求与报价核准
// 只读核对真采购申请（4,069 张）与申请明细（9,209 行）。
// 数据全部来自 /api/tnet/procurement/requests 与 /api/tnet/procurement/lines；本组件只读，不办理。
import { useProcurementLedger, describeProcurementLedger } from './useProcurementLedger';

export default function ProcurementLedgerReview() {
  const s = useProcurementLedger();
  return (
    <section className="proc-ledger-review" data-testid="procurement-ledger-review" aria-label="采购需求与报价真数据">
      <div className="ui-panel-head">
        <h3>采购需求与报价真数据</h3>
      </div>
      <p className="proc-ledger-note">{describeProcurementLedger(s)}</p>
      {s.error ? (
        <p className="proc-ledger-empty">采购需求与报价读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.requests.length === 0 ? (
        <p className="proc-ledger-empty">
          {s.loading ? '正在核对采购需求与报价真数据…' : '采购申请暂无记录，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="proc-ledger-table">
          <thead>
            <tr>
              <th>申请单号</th>
              <th>标题</th>
              <th>申请人</th>
              <th>状态</th>
              <th>创建时间</th>
            </tr>
          </thead>
          <tbody>
            {s.requests.map((r) => (
              <tr key={r.id}>
                <td>{r.requestNo}</td>
                <td>{r.title}</td>
                <td>{r.applicant}</td>
                <td>{r.status}</td>
                <td>{r.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
