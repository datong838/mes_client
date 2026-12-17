// MoldLedgerReview.tsx —— N20 · MOLD-01 模具定义与技术验收
// 只读核对真模具台账（6,212 副在册）与身份（6,212 副，状态映射缺失）。
// 数据全部来自 /api/tnet/tooling 与 /api/tnet/mold/identity；本组件只读，不办理。
import { useMoldLedger, describeMoldLedger } from './useMoldLedger';

export default function MoldLedgerReview() {
  const s = useMoldLedger();
  return (
    <section className="mold-ledger-review" data-testid="mold-ledger-review" aria-label="模具台账真数据">
      <div className="ui-panel-head">
        <h3>模具台账与身份真数据</h3>
      </div>
      <p className="mold-ledger-note">{describeMoldLedger(s)}</p>
      {s.error ? (
        <p className="mold-ledger-empty">模具台账读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="mold-ledger-empty">
          {s.loading ? '正在核对模具台账真数据…' : '模具台账暂无在册模具，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="mold-ledger-table">
          <thead>
            <tr>
              <th>模具编号</th>
              <th>模具名称</th>
              <th>使用次数</th>
              <th>最近使用</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.id}>
                <td>{r.moldCode}</td>
                <td>{r.moldName}</td>
                <td>{r.usageCount}</td>
                <td>{r.lastUsedAt}</td>
                <td>{r.statusRaw}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {s.stats ? (
        <p className="mold-ledger-foot">
          台账口径：在册 {s.stats.totalMolds.toLocaleString('zh-CN')} 副、待交接 {s.stats.pendingHandover}、逾期保养 {s.stats.overdueMaintenance}、今日验收 {s.stats.acceptedToday}、返修记录 {s.stats.repairRecords}
          {s.statusMappingMissing ? '；状态映射缺失（statusRaw 原始值）' : ''}
        </p>
      ) : null}
      {s.note ? <p className="mold-ledger-foot">{s.note}</p> : null}
    </section>
  );
}
