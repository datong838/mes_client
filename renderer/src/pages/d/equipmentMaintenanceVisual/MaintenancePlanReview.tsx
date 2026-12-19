// MaintenancePlanReview.tsx —— N24 · EQ-02 报障、维修与备件
// 只读核对设备保养计划记录（100 条，有保养周期 18 台、未知 82 台）与维修/备件口径（真实工单 0、备件 0）。
// 数据全部来自 /api/tnet/equipment/maintenance-plans 与 /api/tnet/equipment/repairs；本组件只读，不办理。
import { useMaintenancePlans, describeMaintenancePlans } from './useMaintenancePlans';

export default function MaintenancePlanReview() {
  const s = useMaintenancePlans();
  return (
    <section className="mt-plan-review" data-testid="maintenance-plan-review" aria-label="设备保养计划记录">
      <div className="ui-panel-head">
        <h3>设备保养计划与维修记录（真实底数）</h3>
      </div>
      <p className="mt-plan-note">{describeMaintenancePlans(s)}</p>
      {s.error ? (
        <p className="mt-plan-empty">设备保养计划读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="mt-plan-empty">
          {s.loading ? '正在核对设备保养计划记录…' : '保养计划暂无记录，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="mt-plan-table">
          <thead>
            <tr>
              <th>设备编号</th>
              <th>设备名称</th>
              <th>保养周期(天)</th>
              <th>首次保养</th>
              <th>下次到期</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.sbbh}>
                <td>{r.sbbh}</td>
                <td>{r.sbmc}</td>
                <td>{r.careDays > 0 ? r.careDays : '未配置'}</td>
                <td>{(r.initCareDate || '').replace(/\s*0:00:00$/, '')}</td>
                <td>{r.nextDue ?? '—'}</td>
                <td>{r.status === 'unknown' ? '周期未知' : r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {s.reason ? <p className="mt-plan-foot">{s.reason}</p> : null}
    </section>
  );
}
