// ProcurementLedgerReview.tsx —— N38 · BUY-01 需求与报价核准
// 只读核对真采购申请（4,069 张）与申请明细（9,209 行）。
// 数据全部来自 /api/tnet/procurement/requests 与 /api/tnet/procurement/lines；本组件只读，不办理。
import { Fragment, useState } from 'react';
import { useProcurementLedger, describeProcurementLedger, type ProcurementRequestRow } from './useProcurementLedger';
import { setCurrentObject } from '../../../components/chainNav/currentObjectStore';

const STATUS_TEXT: Record<string, string> = {
  DRAFT: '草稿',
  APPROVED: '已批准',
  SUBMITTED: '已提交',
  REJECTED: '已拒绝',
  CANCELLED: '已取消',
  CLOSED: '已关闭',
};
export function statusText(status: string): string {
  const k = String(status || '').trim().toUpperCase();
  if (!k) return '—';
  return STATUS_TEXT[k] || status;
}

export default function ProcurementLedgerReview() {
  const s = useProcurementLedger();
  const [openNo, setOpenNo] = useState<string | null>(null);
  const toggle = (r: ProcurementRequestRow) => {
    const next = openNo === r.requestNo ? null : r.requestNo;
    setOpenNo(next);
    if (next) {
      // 选中的申请单即「当前对象」：链导航去采购单编制时带同一单号（?orderNo=）
      setCurrentObject({
        page: '/page/procurement',
        key: 'orderNo',
        value: r.requestNo,
        targets: { '/page/purchase-order': 'orderNo' },
      });
    } else {
      setCurrentObject(null);
    }
  };
  return (
    <section className="proc-ledger-review" data-testid="procurement-ledger-review" aria-label="采购需求与报价真数据">
      <div className="ui-panel-head">
        <h3>采购需求与报价真数据</h3>
      </div>
      <p className="proc-ledger-note">{describeProcurementLedger(s)}</p>
      {s.error ? (
        <p className="proc-ledger-empty">采购需求与报价读取失败：{s.error}，请检查服务是否可用后重试。</p>
      ) : s.requests.length === 0 ? (
        <p className="proc-ledger-empty">
          {s.loading ? '正在核对采购需求与报价真数据…' : '采购申请暂无记录，本页不展示此类条目。'}
        </p>
      ) : (
        <table className="proc-ledger-table">
          <thead>
            <tr>
              <th>申请单号</th>
              <th>标题</th>
              <th>申请人</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>明细</th>
            </tr>
          </thead>
          <tbody>
            {s.requests.map((r) => {
              const open = openNo === r.requestNo;
              return (
                <Fragment key={r.id}>
                  <tr>
                    <td>{r.requestNo}</td>
                    <td>{r.title}</td>
                    <td>{/^\d+$/.test(String(r.applicant || '').trim()) ? `申请人工号 ${r.applicant}` : r.applicant}</td>
                    <td>{statusText(r.status)}</td>
                    <td>{r.createdAt}</td>
                    <td>
                      <button type="button" className="link proc-ledger-toggle" aria-expanded={open} onClick={() => toggle(r)}>
                        {open ? '收起明细' : `明细 ${r.lines.length} 行`}
                      </button>
                    </td>
                  </tr>
                  {open && (
                    <tr className="proc-ledger-detail">
                      <td colSpan={6}>
                        <div className="proc-ledger-lines">
                          <table>
                            <thead>
                              <tr>
                                <th>物料编码</th>
                                <th>物料名称</th>
                                <th>申请数量</th>
                                <th>已收数量</th>
                                <th>单价(元)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.lines.length ? (
                                r.lines.map((l) => (
                                  <tr key={l.id}>
                                    <td>{l.materialCode || '—'}</td>
                                    <td>{l.materialName || '—'}</td>
                                    <td>{l.quantity} {l.unit}</td>
                                    <td>{l.receivedQty} {l.unit}</td>
                                    <td>{l.unitPrice > 0 ? l.unitPrice.toFixed(2) : '—'}</td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td colSpan={5}>该申请单未带回明细行。</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                          <p className="proc-ledger-next">
                            <span>下一环节：采购单编制与签发</span>
                            <a className="link" href={`#/page/purchase-order?orderNo=${encodeURIComponent(r.requestNo)}`}>
                              带本申请单去编制采购单 →
                            </a>
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
