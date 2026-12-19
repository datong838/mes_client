// LifecycleLedgerReview.tsx —— N22 · MOLD-03 使用、维修与受控复用
// 只读核对真模具寿命台账（6,212 副）与在用模具（6,329 副，设计寿命未录入）。
// 数据全部来自 /api/tnet/tooling/lifecycle 与 /api/tnet/page/tooling-design-life；本组件只读，不办理。
import { useLifecycleLedger, describeLifecycleLedger } from './useLifecycleLedger';

export default function LifecycleLedgerReview() {
  const s = useLifecycleLedger();
  const emptyNote = s.note || '';
  return (
    <section className="ml-ledger-review" data-testid="lifecycle-ledger-review" aria-label="模具寿命台账真数据">
      <div className="ui-panel-head">
        <h3>模具寿命与设计寿命真数据</h3>
      </div>
      <p className="ml-ledger-note">{describeLifecycleLedger(s)}</p>
      {s.error ? (
        <p className="ml-ledger-empty">模具寿命台账读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="ml-ledger-empty">
          {s.loading ? '正在核对模具寿命台账真数据…' : '模具寿命台账暂无在册模具，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="ml-ledger-table">
          <thead>
            <tr>
              <th>模具编号</th>
              <th>模具名称</th>
              <th>已用模次</th>
              <th>设计寿命</th>
              <th>剩余寿命</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.id}>
                <td>{r.toolingCode}</td>
                <td>{r.toolingName}</td>
                <td>{r.usedCount}</td>
                <td>{r.designLife > 0 ? r.designLife : '未录入'}</td>
                <td>{r.remainingLife === null ? '—' : r.remainingLife}</td>
                <td>{r.status === 'UNLIMITED' ? '未设寿命上限' : r.status === 'EXHAUSTED' ? '已用满' : r.status === 'ACTIVE' ? '在用' : r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {emptyNote ? <p className="ml-ledger-foot">{emptyNote}</p> : null}
      {s.designLifeNote ? <p className="ml-ledger-foot">{s.designLifeNote}</p> : null}
    </section>
  );
}
