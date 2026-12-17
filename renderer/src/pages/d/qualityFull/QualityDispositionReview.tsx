// QualityDispositionReview.tsx —— N35 · QLT-03 隔离品用途与处置
// 只读核对隔离品与处置真数据（物料批次 6,413 全待检、不合格 0/处置 0/放行 0、caseAvailable=false）。
// 数据全部来自 /api/tnet/page/quality-disposition-reality 与 /api/tnet/page/quality-reality-summary；本组件只读，不办理。
import { useQualityDisposition, describeQualityDisposition } from './useQualityDisposition';

export default function QualityDispositionReview() {
  const s = useQualityDisposition();
  const cells: { k: string; v: number }[] = [
    { k: '物料批次', v: s.lotsTotal },
    { k: '待检批次', v: s.lotsPending },
    { k: '不合格', v: s.nonconformances },
    { k: '处置决定', v: s.dispositions },
    { k: '放行', v: s.releases },
    { k: '真检验单', v: s.inspectionsReal },
  ];
  return (
    <section className="qdis-review" data-testid="quality-disposition-review" aria-label="隔离品与处置真数据">
      <div className="ui-panel-head">
        <h3>隔离品与处置真数据</h3>
      </div>
      <p className="qdis-note">{describeQualityDisposition(s)}</p>
      {s.error ? (
        <p className="qdis-empty">隔离品与处置读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : (
        <>
          <div className="qdis-grid">
            {cells.map((r) => (
              <div key={r.k} className="qdis-cell">
                <small>{r.k}</small>
                <strong>{r.v}</strong>
              </div>
            ))}
          </div>
          {s.qaStates.length > 0 ? (
            <p className="qdis-foot">
              老库质量状态原值计数（无字典）：{s.qaStates.map((q) => `qaState=${q.state} ${q.count.toLocaleString('zh-CN')} 行`).join('、')}
              （报工完工明细 {s.finishDetails.toLocaleString('zh-CN')} 行）
            </p>
          ) : null}
          {s.reason ? <p className="qdis-foot">{s.reason}</p> : null}
        </>
      )}
    </section>
  );
}
