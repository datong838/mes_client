// @ts-nocheck — N18 / SHOP-02 人工自动报工的真报工核对面板
// 增量新增：只负责「真对象可核」，不改原办理区（同单报工/草稿/更正/独立案例）的任何能力与维度。
// 端面（R22）：左栏产出批次（output/jobs）、右栏老库报工明细按工序（page/reporting）；
// 承接表为 0 时如实显示来源与去哪建，不以本地合成案例充当报工结果、不把已报数量当质量放行。
import React from 'react';
import { useReportingWork, describeReportingWork } from './useReportingWork';

const nfmt = (v: number) => Number(v || 0).toLocaleString('zh-CN');

export default function ReportingWorklist() {
  const w = useReportingWork();
  const hasJobs = w.jobs.length > 0;
  const hasProc = w.byProcess.length > 0;
  return (
    <section className="reporting-worklist" data-testid="reporting-worklist" aria-label="真报工对象核对">
      <header className="reporting-worklist-head">
        <div>
          <small>报工与纠正 / SHOP-02</small>
          <h2>报工对象（真实底数，只读核对）</h2>
          <p className="ui-hint">先看产出批次与老库报工明细真对象，再按实际办理报工或更正；本区不生成报表、不下发工资、不代替质量放行。</p>
        </div>
      </header>
      <p className="reporting-worklist-summary" role="status">{describeReportingWork(w)}</p>

      <div className="reporting-worklist-cols">
        <div className="surface reporting-worklist-main">
          <div className="ui-panel-head"><h3>产出批次（output/jobs）</h3><span>{nfmt(w.jobsTotal)} 张</span></div>
          {hasJobs ? (
            <table className="reporting-worklist-table">
              <thead><tr><th>批次号</th><th>状态</th><th>产出量</th><th>记录数</th></tr></thead>
              <tbody>
                {w.jobs.map((j) => (
                  <tr key={j.jobId}>
                    <td>{j.jobId || '来源缺失'}</td>
                    <td>{j.status || '未标注'}</td>
                    <td>{nfmt(j.outputKg)} kg / {nfmt(j.outputPcs)} 件</td>
                    <td>{nfmt(j.recordCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="reporting-worklist-empty">{w.loading ? '正在读取产出批次…' : w.error ? `读取未完成：${w.error}` : '当前无可核对的产出批次。output/jobs 为空时不补造批次。'}</p>
          )}
          <p className="reporting-worklist-foot">产出批次是实际发生，不等于已质量放行；产出分类与检验按质量端面另行办理。</p>
        </div>

        <div className="surface reporting-worklist-side">
          <div className="ui-panel-head"><h3>报工明细（老库按工序聚合）</h3><span>{nfmt(w.totalRows)} 行</span></div>
          {hasProc ? (
            <table className="reporting-worklist-table">
              <thead><tr><th>工序</th><th>报工行数</th><th>重量</th><th>件数</th></tr></thead>
              <tbody>
                {w.byProcess.map((p) => (
                  <tr key={`${p.processCode}-${p.processName}`}>
                    <td>{p.processName || p.processCode || '来源缺失'}</td>
                    <td>{nfmt(p.rows)}</td>
                    <td>{nfmt(p.weightKg)} kg</td>
                    <td>{nfmt(p.pieces)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="reporting-worklist-empty">{w.loading ? '正在读取报工明细…' : w.error ? `读取未完成：${w.error}` : '当前无可核对的报工明细。老库无记录时如实显示 0，不补造报工。'}</p>
          )}
          <p className="reporting-worklist-foot">报工明细合计 {nfmt(w.totalWeightKg)} kg / {nfmt(w.totalPieces)} 件；报表编制、更正与工资核算承接表为 0，需各自端面另行建立。</p>
        </div>
      </div>
    </section>
  );
}
