// ConversionFlowReview.tsx —— N41 · BUY-03 废铝换棒与转换
// 只读核对原物料流转真数据（出库 8,482 / 入库 4,610 / 领料单 4,328）与转换专表 0。
// 数据全部来自 /api/tnet/page/material-outbound-list、material-inbound-list、material-requisition/list；本组件只读，不办理。
import { useMaterialFlow, describeMaterialFlow } from './useMaterialFlow';

export default function ConversionFlowReview() {
  const s = useMaterialFlow();
  const cells: { k: string; v: string }[] = [
    { k: '老库出库', v: s.outboundTotal.toLocaleString('zh-CN') },
    { k: '出库金额(元)', v: s.outboundAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) },
    { k: '入库', v: s.inboundTotal.toLocaleString('zh-CN') },
    { k: '领料单', v: s.requisitionTotal.toLocaleString('zh-CN') },
  ];
  return (
    <section className="conv-flow-review" data-testid="conversion-flow-review" aria-label="原物料流转真数据">
      <div className="ui-panel-head">
        <h3>原物料流转真数据</h3>
      </div>
      <p className="conv-flow-note">{describeMaterialFlow(s)}</p>
      {s.error ? (
        <p className="conv-flow-empty">原物料流转读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : (
        <>
          <div className="conv-flow-grid">
            {cells.map((r) => (
              <div key={r.k} className="conv-flow-cell">
                <small>{r.k}</small>
                <strong>{r.v}</strong>
              </div>
            ))}
          </div>
          {s.outboundRows.length > 0 ? (
            <table className="conv-flow-table">
              <thead>
                <tr>
                  <th>出库单号</th>
                  <th>领用日期</th>
                  <th>类型</th>
                  <th>金额(元)</th>
                </tr>
              </thead>
              <tbody>
                {s.outboundRows.map((r) => (
                  <tr key={r.no}>
                    <td>{r.no}</td>
                    <td>{r.on}</td>
                    <td>{r.label}</td>
                    <td>{r.qty.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </>
      )}
    </section>
  );
}
