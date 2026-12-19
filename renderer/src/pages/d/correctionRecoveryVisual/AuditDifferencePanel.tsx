// @ts-nocheck — N61 / 审计恢复与安全诊断的「审计差异真对象」核对面板
// 增量新增：只负责「差异可核」，不改原办理区（五个更正家族 / 临时占用恢复）的任何能力与维度。
// 端面（R22）：列出排产项目计划/完工差异真对象；差异不是已更正，负责人/原因缺失如实显示。
import React from 'react';
import { useCorrectionJourney, describeCorrectionJourney } from './useCorrectionJourney';

const nfmt = (v: number) => Number(v || 0).toLocaleString('zh-CN');
// P10：状态列只做展示映射，不改原始状态字段值（OPEN → 待处理）。
const stateLabel = (v: string) => (v === 'OPEN' ? '待处理' : v === 'CLOSED' ? '已关闭' : v);

export default function AuditDifferencePanel() {
  const w = useCorrectionJourney();
  return (
    <section className="crec-audit-panel" data-testid="audit-difference-panel" aria-label="审计差异对象">
      <header className="ui-panel-head">
        <h3>审计差异对象（排产项目计划与完工，只读）</h3>
        <span>{nfmt(w.total)} 项</span>
      </header>
      <p className="recovery-note" role="status">{describeCorrectionJourney(w)}</p>
      {w.items.length > 0 ? (
        <table className="crec-audit-table">
          <thead><tr><th>排产项目</th><th>产品</th><th>计划量</th><th>完工量</th><th>差异</th><th>状态</th></tr></thead>
          <tbody>
            {w.items.map((i) => (
              <tr key={i.id}>
                <td>{i.productionOrderNo || i.id}</td>
                <td>{i.productName || '来源缺失'}</td>
                <td>{nfmt(i.plannedQty)}</td>
                <td>{nfmt(i.actualQty)}</td>
                <td>{nfmt(i.diffQty)}</td>
                <td>{stateLabel(i.status) || '未标注'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="recovery-note">{w.loading ? '正在读取审计差异…' : w.error ? `读取未完成：${w.error}` : '当前无差异记录；没有差异数据时不补造差异。'}</p>
      )}
      <p className="ui-hint">差异原因与负责人暂无数据来源，留空不猜；本页不生成更正单，也不改动任何单据状态。</p>
    </section>
  );
}
