// DeviceLedgerReview.tsx —— N23 · EQ-01 设备定义、能力与投用
// 只读核对真设备台账（100 台）与能力/容量/投用准备口径（全 0、capacity_per_hour 全空）。
// 数据全部来自 /api/tnet/equipment/devices 与 /api/tnet/page/equipment-care-reality；本组件只读，不办理。
import { useDeviceLedger, describeDeviceLedger } from './useDeviceLedger';

export default function DeviceLedgerReview() {
  const s = useDeviceLedger();
  return (
    <section className="dev-ledger-review" data-testid="device-ledger-review" aria-label="设备台账记录">
      <div className="ui-panel-head">
        <h3>设备台账与能力记录（真实底数）</h3>
      </div>
      <p className="dev-ledger-note">{describeDeviceLedger(s)}</p>
      {s.error ? (
        <p className="dev-ledger-empty">设备台账读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="dev-ledger-empty">
          {s.loading ? '正在核对设备台账记录…' : '设备台账暂无在册设备，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="dev-ledger-table">
          <thead>
            <tr>
              <th>设备编号</th>
              <th>设备名称</th>
              <th>规格</th>
              <th>状态</th>
              <th>有效工时</th>
              <th>设计工时</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.sbbh}>
                <td>{r.sbbh}</td>
                <td>{r.sbmc}</td>
                <td>{r.sbgg || '—'}</td>
                <td>{r.syzt}</td>
                <td>{r.yxgh === null ? '—' : r.yxgh}</td>
                <td>{r.sjgh === null ? '—' : r.sjgh}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {s.reason ? <p className="dev-ledger-foot">{s.reason}</p> : null}
    </section>
  );
}
