// EnergySummaryReview.tsx —— N26 · ENE-01 表计与读数
// 只读核对能源计量台账真数据（表计 1 条 LEGACY 占位、绑定 0、在用表 0、用量/分摊 0）。
// 数据全部来自 /api/tnet/page/energy-summary、/energy/usage-drafts、/energy-sharing/shares；本组件只读，不办理。
import { useEnergySummary, describeEnergySummary } from './useEnergySummary';

export default function EnergySummaryReview() {
  const s = useEnergySummary();
  const cells: { k: string; v: number }[] = [
    { k: '表计', v: s.meters },
    { k: 'LEGACY 占位', v: s.legacyMeters },
    { k: '绑定', v: s.bindings },
    { k: '在用表', v: s.activeMeters },
    { k: '用量草稿', v: s.usageDrafts },
    { k: '分摊', v: s.shares },
  ];
  return (
    <section className="ene-summary-review" data-testid="energy-summary-review" aria-label="能源计量台账真数据">
      <div className="ui-panel-head">
        <h3>能源计量台账真数据</h3>
      </div>
      <p className="ene-summary-note">{describeEnergySummary(s)}</p>
      {s.error ? (
        <p className="ene-summary-empty">能源计量台账读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : (
        <div className="ene-summary-grid">
          {cells.map((r) => (
            <div key={r.k} className="ene-summary-cell">
              <small>{r.k}</small>
              <strong>{r.v}</strong>
            </div>
          ))}
        </div>
      )}
      {s.note ? <p className="ene-summary-foot">{s.note}</p> : null}
    </section>
  );
}
