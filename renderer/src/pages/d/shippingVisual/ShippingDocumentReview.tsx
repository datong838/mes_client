// @ts-nocheck — N31 / WH-04 待核发货对象核对面板
// 增量新增：只负责「现有发货单与通知可核」，不改原办理区（通知草稿/出库/关闭）的任何能力与维度。
// P05：说明句与真值底数改业务话，底数（可查张数/单数、通知链 0 行、预约 0 行）收进折叠「数据说明」。
import React from 'react';
import { useShippingDocuments, describeShippingDocuments } from './useShippingDocuments';

const nfmt = (v: number) => Number(v || 0).toLocaleString('zh-CN');

export default function ShippingDocumentReview() {
  const w = useShippingDocuments();
  const [expanded, setExpanded] = React.useState(false); // 2026-12-21 紧凑化：两表默认各显示前 8 行
  return (
    <section className="ship-doc-review" data-testid="shipping-document-review" aria-label="待核发货对象">
      <header className="ui-panel-head">
        <h3>待核发货对象（只读核对）</h3>
        <span>WH-04</span>
      </header>
      <p className="ship-review-note" role="status">可查到真实发货单与通知记录；本页按原通知核对实际拣配与出库，关闭余量不返库存，客户签收与结算另办。</p>
      <div className="ship-doc-cols">
        <div className="surface ship-doc-col">
          <div className="ui-panel-head"><h4>装车实发单</h4></div>
          {w.deliveries.length > 0 ? (
            <table className="ship-doc-table">
              <thead><tr><th>发货单</th><th>客户</th><th>车牌</th><th>数量</th><th>行数</th></tr></thead>
              <tbody>
                {(expanded ? w.deliveries : w.deliveries.slice(0, 8)).map((d) => (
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
            <p className="ship-review-note">{w.loading ? '正在读取发货单…' : w.error ? `读取未完成：${w.error}` : '当前无可核对发货单；没有发货记录时不补造。'}</p>
          )}
        </div>
        <div className="surface ship-doc-col">
          <div className="ui-panel-head"><h4>发货通知层</h4></div>
          {w.notices.length > 0 ? (
            <table className="ship-doc-table">
              <thead><tr><th>通知单</th><th>客户</th><th>通知量</th><th>实发量</th><th>待发量</th></tr></thead>
              <tbody>
                {(expanded ? w.notices : w.notices.slice(0, 8)).map((t) => (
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
            <p className="ship-review-note">{w.loading ? '正在读取通知层…' : w.error ? `读取未完成：${w.error}` : '当前无可核对通知；没有通知记录时不补造。'}</p>
          )}
        </div>
      </div>
      {Math.max(w.deliveries.length, w.notices.length) > 8 && (
        <button type="button" className="link ship-doc-toggle" onClick={() => setExpanded((v) => !v)}>
          {expanded ? '收起（默认显示前 8 行）' : `展开全部（发货 ${w.deliveries.length} / 通知 ${w.notices.length} 行）▾`}
        </button>
      )}
      <details className="ship-doc-truth">
        <summary>数据说明</summary>
        <p className="ship-review-note" role="status">{describeShippingDocuments(w)}</p>
        <p className="ship-review-note">两套单号部分是同一批发货的两个记录层，不重复计数；正数出库须另核真实库存与依据，本区只读核对，不登记发运。</p>
      </details>
    </section>
  );
}
