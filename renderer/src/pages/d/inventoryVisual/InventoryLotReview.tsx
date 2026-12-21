// InventoryLotReview.tsx —— N29 / P06 · WH-02 库存作业与领退
// 只读核对现有材料批次与库存账记录；数据来自 /api/tnet/page/inventory-lots 与 /api/tnet/page/inventory-summary。
// P06：说明句改业务话，底数（批次/余额/维度/历史出库）收进折叠「数据说明」；表上方补占位说明，不造物料名。
import { useInventoryLots, describeInventoryLots } from './useInventoryLots';

export default function InventoryLotReview() {
  const s = useInventoryLots();
  return (
    <section className="inv-lot-review" data-testid="inventory-lot-review" aria-label="库存批次与库存账记录">
      <div className="ui-panel-head">
        <h3>库存批次与库存账记录（只读核对）</h3>
      </div>
      <p className="inv-lot-note">按批次号、质量状态与创建日期核对现有材料批次；账面数量暂未承接。</p>
      <p className="inventory-lot-placeholder-note">当前批次有真实批号与质量状态，物料名称尚未随批次带出，显示为未关联；此处只核批次事实，不补造物料信息。</p>
      {s.error ? (
        <p className="inv-lot-empty">库存批次读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="inv-lot-empty">
          {s.loading ? '正在核对现有库存批次…' : '材料批次暂无记录，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="inv-lot-table">
          <thead>
            <tr>
              <th>批次号</th>
              <th>物料编码</th>
              <th>质量状态</th>
              <th>创建日期</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.lotNo}>
                <td>{r.lotNo}</td>
                <td>{r.itemCode}</td>
                <td>{r.qualityStatus === 'pending' ? '待检' : r.qualityStatus}</td>
                <td>{r.createdOn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <details className="inventory-data-note">
        <summary>数据说明</summary>
        <p>{describeInventoryLots(s)}</p>
      </details>
    </section>
  );
}
