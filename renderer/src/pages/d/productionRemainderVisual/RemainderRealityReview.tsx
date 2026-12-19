// RemainderRealityReview.tsx —— N16 · PLN-04 余量重排、关闭与重开
// 只读核对余量处理明细真口径（原派工 4,766 作业；重排/关闭/快照/候选/处置全 0）。
// 数据全部来自 /api/tnet/page/production-remainder-reality；本组件只读，不办理。
import { useRemainderReality, describeRemainderReality } from './useRemainderReality';

export default function RemainderRealityReview() {
  const s = useRemainderReality();
  const m = s.summary;
  const rows: { k: string; v: number }[] = m
    ? [
        { k: '原派工作业', v: m.assignments },
        { k: '重排', v: m.changes },
        { k: '关闭', v: m.closures },
        { k: '状态快照', v: m.snapshots },
        { k: '候选', v: m.candidates },
        { k: '处置', v: m.dispositions },
      ]
    : [];
  return (
    <section className="remain-reality" data-testid="remainder-reality-review" aria-label="余量处理明细当前记录">
      <div className="ui-panel-head">
        <h3>余量处理明细当前记录</h3>
      </div>
      <p className="remain-reality-note">{describeRemainderReality(s)}</p>
      {s.error ? (
        <p className="remain-reality-empty">当前记录暂时读不到，请稍后再试。</p>
      ) : rows.length === 0 ? (
        <p className="remain-reality-empty">
          {s.loading ? '正在核对余量处理明细…' : '现有数据没有已派工作业可处理，本页不展示此类条目。'}
        </p>
      ) : (
        <div className="remain-reality-grid">
          {rows.map((r) => (
            <div key={r.k} className="remain-reality-cell">
              <small>{r.k}</small>
              <strong>{r.v}</strong>
            </div>
          ))}
        </div>
      )}
      {rows.length > 0 ? (
        <p className="remain-reality-zero" data-testid="remainder-zero-note">这些 0 是现有数据确实没有办理记录，不是补零；有原作业后才谈可处理余量。</p>
      ) : null}
      {s.reason ? <p className="remain-reality-reason">{s.reason}</p> : null}
      {s.note ? <p className="remain-reality-foot">{s.note}</p> : null}
    </section>
  );
}
