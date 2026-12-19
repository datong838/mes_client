// QualityScopeReview.tsx —— N36 · QLT-03 免检与件质量
// 只读核对真供应商/物料（187 家 / 6,496 个）与免检/件质量口径（全 0；完工明细 307,199 行真质量状态）。
// 数据全部来自 /api/tnet/page/quality-scope-reality；本组件只读，不办理。
import { useQualityScope, describeQualityScope } from './useQualityScope';

export default function QualityScopeReview() {
  const s = useQualityScope();
  const cells: { k: string; v: number }[] = [
    { k: '可用供应商', v: s.suppliers },
    { k: '可用物料', v: s.items },
    { k: '免检依据版本', v: s.exemptionRevisions },
    { k: '免检使用', v: s.exemptionUses },
    { k: '检验观察', v: s.observations },
    { k: '测量尝试', v: s.attempts },
  ];
  return (
    <section className="qs-scope-review" data-testid="quality-scope-review" aria-label="免检与件质量记录">
      <div className="ui-panel-head">
        <h3>免检与件质量记录（真实底数）</h3>
      </div>
      <p className="qs-scope-note">{describeQualityScope(s)}</p>
      {s.error ? (
        <p className="qs-scope-empty">免检与件质量读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : (
        <>
          <div className="qs-scope-grid">
            {cells.map((r) => (
              <div key={r.k} className="qs-scope-cell">
                <small>{r.k}</small>
                <strong>{r.v}</strong>
              </div>
            ))}
          </div>
          {s.supplierRows.length > 0 ? (
            <table className="qs-scope-table">
              <thead>
                <tr>
                  <th>供应商编码</th>
                  <th>供应商名称</th>
                </tr>
              </thead>
              <tbody>
                {s.supplierRows.map((r) => (
                  <tr key={r.code}>
                    <td>{r.code}</td>
                    <td>{r.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {s.finishTotal > 0 ? (
            <p className="qs-scope-foot">
              现有记录中的质量状态（完工明细 {s.finishTotal.toLocaleString('zh-CN')} 行）：正常 {s.qaNormal.toLocaleString('zh-CN')} / 返工 {s.qaRework.toLocaleString('zh-CN')} / 报废 {s.qaScrap.toLocaleString('zh-CN')}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
