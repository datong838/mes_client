// @ts-nocheck — N31 / WH-04 真发货对象核对面板
// 增量新增：只负责「真发货单与通知可核」，不改原办理区（合成会话/通知草稿/出库/关闭）的任何能力与维度。
// 端面（R22）：左栏装车实发单、右栏通知层待发量；空态写来源，不拿本地案例充当发货结果。
import React from 'react';
import { useShippingDocuments, describeShippingDocuments } from './useShippingDocuments';

const nfmt = (v: number) => Number(v || 0).toLocaleString('zh-CN');

export default function ShippingDocumentReview() {
  const w = useShippingDocuments();
  return (
    <section className="ship-doc-review" data-testid="shipping-document-review" aria-label="真发货对象核对">
      <header className="ui-panel-head">
        <h3>发货对象（真实底数，只读核对）</h3>
        <span>WH-04</span>
      </header>
      <p className="ship-review-note" role="status">{describeShippingDocuments(w)}</p>
      <div className="ship-doc-cols">
        <div className="surface ship-doc-col">
          <div className="ui-panel-head"><h4>装车实发单（xsfhdml）</h4><span>{nfmt(w.deliveriesTotal)} 张</span></div>
          {w.deliveries.length > 0 ? (
            <table className="ship-doc-table">
              <thead><tr><th>发货单</th><th>客户</th><th>车牌</th><th>数量</th><th>行数</th></tr></thead>
              <tbody>
                {w.deliveries.map((d) => (
                  <tr key={d.docNo}>
                    <td>{d.docNo || '来源缺失'}</td>
                    <td>{d.customerName || d.customerCode || '来源缺失'}</td>
                    <td>{d.carNo || '—'}</td>
                    <td>{nfmt(d.qty)} {d.weightKg ? `/ ${nfmt(d.weightKg)} kg` : ''}</td>
                    <td>{nfmt(d.lineCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="ship-review-note">{w.loading ? '正在读取发货单…' : w.error ? `读取未完成：${w.error}` : '当前无可核对发货单。delivery 无记录时不补造。'}</p>
          )}
        </div>
        <div className="surface ship-doc-col">
          <div className="ui-panel-head"><h4>发货通知层（fhdml/fhdnr）</h4><span>{nfmt(w.noticesTotal)} 单</span></div>
          {w.notices.length > 0 ? (
            <table className="ship-doc-table">
              <thead><tr><th>通知单</th><th>客户</th><th>通知量</th><th>实发量</th><th>待发量</th></tr></thead>
              <tbody>
                {w.notices.map((t) => (
                  <tr key={t.docNo}>
                    <td>{t.docNo || '来源缺失'}</td>
                    <td>{t.customerName || '来源缺失'}</td>
                    <td>{nfmt(t.noticeQty)}</td>
                    <td>{nfmt(t.shippedQty)}</td>
                    <td>{nfmt(t.pendingQty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="ship-review-note">{w.loading ? '正在读取通知层…' : w.error ? `读取未完成：${w.error}` : '当前无可核对通知。通知链 0 行时不补造通知。'}</p>
          )}
        </div>
      </div>
      <p className="ship-review-note">两套单号部分是同一批发货的两个记录层，不重复计数；正数出库须另核真实库存与依据，本区不登记发运。</p>
    </section>
  );
}
