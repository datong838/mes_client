// QualityStandardReview.tsx —— N33 · QLT-01 标准与检验准备
// 只读核对真检验项类型字典（7 个）与标准清单（0 条）。
// 数据全部来自 /api/tnet/page/inspectionStandards 与 /api/tnet/page/qualityStandards；本组件只读，不办理。
import { useQualityStandard, describeQualityStandard } from './useQualityStandard';

export default function QualityStandardReview() {
  const s = useQualityStandard();
  return (
    <section className="qs-standard-review" data-testid="quality-standard-review" aria-label="质量标准与检验项类型记录">
      <div className="ui-panel-head">
        <h3>检验项类型与标准记录（真实底数）</h3>
      </div>
      <p className="qs-standard-note">{describeQualityStandard(s)}</p>
      {s.error ? (
        <p className="qs-standard-empty">质量标准读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.itemTypes.length === 0 ? (
        <p className="qs-standard-empty">
          {s.loading ? '正在核对质量标准与检验项类型记录…' : '检验项类型暂无记录，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="qs-standard-table">
          <thead>
            <tr>
              <th>类型编号</th>
              <th>检验项类型</th>
              <th>值类型</th>
            </tr>
          </thead>
          <tbody>
            {s.itemTypes.map((r) => (
              <tr key={r.itemTypeId}>
                <td>{r.itemTypeId}</td>
                <td>{r.itemTypeName}</td>
                <td>{r.hvType}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {s.note ? <p className="qs-standard-foot">{s.note}</p> : null}
    </section>
  );
}
