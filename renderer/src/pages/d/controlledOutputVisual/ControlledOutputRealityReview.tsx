import React from 'react';
import { useControlledOutputReality } from './useControlledOutputReality';

// N65 · DOC-03 模板与受控输出 —— 真口径只读核对区（补充层）。
// 展示 reportPreview / reportColumnsDraft / outputHistory / output/jobs /
// report-correction-reality-summary 的真实底数与空态；只读核对，不办理、不写任何业务状态。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function ControlledOutputRealityReview() {
  const {
    loading,
    error,
    previewRows,
    columnCount,
    columnSample,
    outputHistoryTotal,
    outputJobsTotal,
    productionReports,
    correctionApplications,
  } = useControlledOutputReality();

  return (
    <section
      className="cout-reality-review"
      data-testid="controlled-output-reality-review"
      aria-label="模板与受控输出真口径底数核对"
    >
      <div className="ui-panel-head">
        <h3>模板与受控输出真口径底数（只读核对）</h3>
      </div>
      {loading ? (
        <p className="cout-reality-note">正在读取报工与产出底数…</p>
      ) : error ? (
        <p className="cout-reality-empty">读取失败：{error}</p>
      ) : (
        <>
          <div className="cout-reality-grid">
            <div className="cout-reality-cell">
              <small>报工产出历史</small>
              <strong>{fmt(outputHistoryTotal)}</strong>
            </div>
            <div className="cout-reality-cell">
              <small>产出批次</small>
              <strong>{fmt(outputJobsTotal)}</strong>
            </div>
            <div className="cout-reality-cell">
              <small>生产报工</small>
              <strong>{fmt(productionReports)}</strong>
            </div>
            <div className="cout-reality-cell">
              <small>报工更正申请</small>
              <strong>{fmt(correctionApplications)}</strong>
            </div>
            <div className="cout-reality-cell">
              <small>列草稿（{columnSample ?? '—'}）</small>
              <strong>{fmt(columnCount)}</strong>
            </div>
          </div>
          <div className="cout-reality-preview">
            <small className="cout-reality-sub">报表预览三表行数（reportPreview）</small>
            <div className="cout-reality-preview-rows">
              {previewRows.length === 0 ? (
                <span className="cout-reality-none">报表预览暂无可读行。</span>
              ) : (
                previewRows.map((row) => (
                  <span className="cout-reality-tag" key={row.id}>
                    {row.name} {fmt(row.value)} {row.unit}
                  </span>
                ))
              )}
            </div>
          </div>
          <p className="cout-reality-note">
            受控输出域 report_* 20 表全 0：没有报表模板、数据集、公式程序与输出作业；上面是报工与产出侧的真实底数，不是本页受控输出记录。
          </p>
          <p className="cout-reality-foot">
            来源：GET /api/tnet/page/reportPreview · /api/tnet/page/reportColumnsDraft · /api/tnet/page/outputHistory ·
            /api/tnet/output/jobs · /api/tnet/page/report-correction-reality-summary · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
