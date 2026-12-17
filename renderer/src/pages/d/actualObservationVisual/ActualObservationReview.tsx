// ActualObservationReview.tsx —— N19 · SHOP-03 现场观察与交接
// 只读核对真产出观察（老库 643 组，legacy.full.produceFinishDetails）与新库现场观察记录（0 条）。
// 数据全部来自 /api/tnet/actual-observation 与 /api/tnet/actual-observation/list；本组件只读，不办理。
import { useActualObservation, describeActualObservation } from './useActualObservation';

export default function ActualObservationReview() {
  const s = useActualObservation();
  return (
    <section className="ao-real-review" data-testid="actual-observation-review" aria-label="现场产出观察真数据">
      <div className="ui-panel-head">
        <h3>现场产出观察真数据</h3>
      </div>
      <p className="ao-real-note">{describeActualObservation(s)}</p>
      {s.error ? (
        <p className="ao-real-empty">现场产出观察读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="ao-real-empty">
          {s.loading ? '正在核对现场产出观察真数据…' : '老库暂无产出观察组；新库现场观察记录 0 条，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="ao-real-table">
          <thead>
            <tr>
              <th>产品</th>
              <th>工序</th>
              <th>观察重量(kg)</th>
              <th>观察件数</th>
              <th>记录数</th>
              <th>观察时间</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.id}>
                <td>{r.productCode}</td>
                <td>{r.processCode}</td>
                <td>{r.observedKg.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>{r.observedPcs.toLocaleString('zh-CN')}</td>
                <td>{r.recordCount}</td>
                <td>{r.observedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!s.loading && !s.error && s.listCount > 0 ? (
        <p className="ao-real-foot">新库现场观察记录 {s.listCount} 条（按观察时间倒序）。</p>
      ) : null}
    </section>
  );
}
