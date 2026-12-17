// InventoryLotReview.tsx —— N29 · WH-02 库存作业与领退
// 只读核对真材料批次（6,413 个）与库存账口径（余额 1 行 LEGACY、维度余额 0、老库出库 8,482 张）。
// 数据全部来自 /api/tnet/page/inventory-lots 与 /api/tnet/page/inventory-summary；本组件只读，不办理。
import { useInventoryLots, describeInventoryLots } from './useInventoryLots';

export default function InventoryLotReview() {
  const s = useInventoryLots();
  return (
    <section className="inv-lot-review" data-testid="inventory-lot-review" aria-label="库存批次真数据">
      <div className="ui-panel-head">
        <h3>库存批次与库存账真数据</h3>
      </div>
      <p className="inv-lot-note">{describeInventoryLots(s)}</p>
      {s.error ? (
        <p className="inv-lot-empty">库存批次读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.rows.length === 0 ? (
        <p className="inv-lot-empty">
          {s.loading ? '正在核对库存批次真数据…' : '材料批次暂无记录，本页不展示此类条目。'}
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
    </section>
  );
}
